/**
 * tests/approval-core.test.js
 * Level 3: M-of-N 审批状态机测试
 *
 * 学习目标：
 *   - 理解状态机测试（状态转换、边界条件）
 *   - 学习如何 mock 异步函数（verifyFn）
 *   - 掌握时间相关测试（vi.useFakeTimers）
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ApprovalRequest, ApprovalManager, STATUS } from '../src/approval-core.js'

// mock 签名验证函数：总是返回 true（测试业务逻辑，不测签名）
const alwaysValid = async () => true
const alwaysInvalid = async () => false

function makeRequest(overrides = {}) {
  return new ApprovalRequest({
    id: 'req-001',
    requester: 'agent-1',
    resource: 'db/prod',
    action: 'delete',
    reason: '清理过期数据',
    threshold: 2,
    approvers: ['alice', 'bob', 'carol'],
    ttlMs: 60_000,
    ...overrides,
  })
}

// ── Level 3a: 基础状态流转 ────────────────────────────────────────────────────

describe('审批基础流程', () => {
  it('新建请求状态为 pending', () => {
    const req = makeRequest()
    expect(req.status).toBe(STATUS.PENDING)
  })

  it('2-of-3：两票通过后状态变为 approved', async () => {
    const req = makeRequest()
    await req.decide('alice', 'approve', 'sig1', 'SN1', alwaysValid)
    expect(req.status).toBe(STATUS.PENDING)

    await req.decide('bob', 'approve', 'sig2', 'SN2', alwaysValid)
    expect(req.status).toBe(STATUS.APPROVED)
  })

  it('2-of-3：两票拒绝后状态变为 rejected', async () => {
    const req = makeRequest()
    await req.decide('alice', 'reject', 'sig1', 'SN1', alwaysValid)
    await req.decide('bob', 'reject', 'sig2', 'SN2', alwaysValid)
    expect(req.status).toBe(STATUS.REJECTED)
  })

  it('一票拒绝不影响最终通过', async () => {
    const req = makeRequest()
    await req.decide('alice', 'reject', 'sig1', 'SN1', alwaysValid)
    await req.decide('bob', 'approve', 'sig2', 'SN2', alwaysValid)
    await req.decide('carol', 'approve', 'sig3', 'SN3', alwaysValid)
    expect(req.status).toBe(STATUS.APPROVED)
  })
})

// ── Level 3b: 错误处理 ────────────────────────────────────────────────────────

describe('审批错误处理', () => {
  it('不在审批人列表中时抛出错误', async () => {
    const req = makeRequest()
    await expect(req.decide('dave', 'approve', 'sig', 'SN', alwaysValid))
      .rejects.toThrow('不在审批人列表中')
  })

  it('同一人不能审批两次', async () => {
    const req = makeRequest()
    await req.decide('alice', 'approve', 'sig1', 'SN1', alwaysValid)
    await expect(req.decide('alice', 'approve', 'sig2', 'SN2', alwaysValid))
      .rejects.toThrow('已提交过审批意见')
  })

  it('签名验证失败时抛出错误', async () => {
    const req = makeRequest()
    await expect(req.decide('alice', 'approve', 'bad-sig', 'SN1', alwaysInvalid))
      .rejects.toThrow('签名验证失败')
  })

  it('已通过的请求不能再审批', async () => {
    const req = makeRequest()
    await req.decide('alice', 'approve', 'sig1', 'SN1', alwaysValid)
    await req.decide('bob', 'approve', 'sig2', 'SN2', alwaysValid)
    await expect(req.decide('carol', 'approve', 'sig3', 'SN3', alwaysValid))
      .rejects.toThrow('无法再审批')
  })

  it('无效 decision 值抛出错误', async () => {
    const req = makeRequest()
    await expect(req.decide('alice', 'maybe', 'sig', 'SN', alwaysValid))
      .rejects.toThrow('decision 必须是 approve 或 reject')
  })
})

// ── Level 3c: 过期处理 ────────────────────────────────────────────────────────

describe('审批过期', () => {
  it('过期后审批抛出错误', async () => {
    vi.useFakeTimers()
    const req = makeRequest({ ttlMs: 1000 })
    vi.advanceTimersByTime(2000)

    await expect(req.decide('alice', 'approve', 'sig', 'SN', alwaysValid))
      .rejects.toThrow('已过期')
    expect(req.status).toBe(STATUS.EXPIRED)
    vi.useRealTimers()
  })
})

// ── Level 3d: 计数辅助方法 ────────────────────────────────────────────────────

describe('审批计数', () => {
  it('approveCount 和 rejectCount 正确', async () => {
    const req = makeRequest()
    await req.decide('alice', 'approve', 'sig1', 'SN1', alwaysValid)
    await req.decide('bob', 'reject', 'sig2', 'SN2', alwaysValid)
    expect(req.approveCount()).toBe(1)
    expect(req.rejectCount()).toBe(1)
  })
})

// ── Level 3e: ApprovalManager ─────────────────────────────────────────────────

describe('ApprovalManager', () => {
  let manager

  beforeEach(() => {
    manager = new ApprovalManager()
  })

  it('创建并获取请求', () => {
    const req = manager.create({
      id: 'r1', requester: 'a', resource: 'x', action: 'y',
      reason: 'z', threshold: 1, approvers: ['alice'],
    })
    expect(manager.get('r1')).toBe(req)
  })

  it('获取不存在的请求返回 null', () => {
    expect(manager.get('nonexistent')).toBeNull()
  })

  it('list 返回所有请求', () => {
    manager.create({ id: 'r1', requester: 'a', resource: 'x', action: 'y', reason: 'z', threshold: 1, approvers: ['a'] })
    manager.create({ id: 'r2', requester: 'b', resource: 'x', action: 'y', reason: 'z', threshold: 1, approvers: ['b'] })
    expect(manager.list()).toHaveLength(2)
  })

  it('delete 后 get 返回 null', () => {
    manager.create({ id: 'r1', requester: 'a', resource: 'x', action: 'y', reason: 'z', threshold: 1, approvers: ['a'] })
    manager.delete('r1')
    expect(manager.get('r1')).toBeNull()
  })
})
