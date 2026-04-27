/**
 * tests/integration.test.js
 * Level 5: 端到端集成测试
 *
 * 学习目标：
 *   - 理解完整业务流程的测试
 *   - 学习如何组合多个模块
 *   - 掌握真实场景的测试设计
 *
 * 场景：
 *   1. AI Agent 发起敏感操作请求
 *   2. 两位审批人用 UKEY 签名审批
 *   3. 审批通过后执行操作
 *
 *   4. 用户登记数字遗产
 *   5. 时间锁触发
 *   6. 两位受益人联合解锁
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { startMockServer, stopMockServer, resetMockState } from './mock-middleware/index.js'
import { verifyPIN, eccSign, eccVerify, encryptForSession, decryptForSession } from '../src/ukey-client.js'
import { ApprovalManager, STATUS } from '../src/approval-core.js'
import { DigitalAsset, LegacyManager, ASSET_STATUS, registerAsset, unlockAsset } from '../src/digital-legacy.js'

let server

beforeAll(async () => { server = await startMockServer(23001) })
afterAll(async () => { await stopMockServer(server) })
beforeEach(async () => { await resetMockState() })

// ── 场景 1: AI Agent 审批流程 ─────────────────────────────────────────────────

describe('完整审批流程', () => {
  it('AI Agent 发起请求 → 两人审批 → 通过', async () => {
    const manager = new ApprovalManager()

    // Step 1: AI Agent 发起请求
    const req = manager.create({
      id: 'req-e2e-001',
      requester: 'claude-agent',
      resource: 'database/prod/users',
      action: 'bulk-delete',
      reason: '清理 90 天前的匿名用户',
      threshold: 2,
      approvers: ['alice', 'bob', 'carol'],
    })
    expect(req.status).toBe(STATUS.PENDING)

    // Step 2: alice 用 UKEY 签名审批
    await verifyPIN('123456')
    const alicePayload = req._signPayload('alice', 'approve')
    const aliceSig = await eccSign(alicePayload)

    const status1 = await req.decide('alice', 'approve', aliceSig, 'SN-ALICE', eccVerify)
    expect(status1).toBe(STATUS.PENDING)

    // Step 3: bob 用 UKEY 签名审批
    await resetMockState()
    await verifyPIN('123456')
    const bobPayload = req._signPayload('bob', 'approve')
    const bobSig = await eccSign(bobPayload)

    const status2 = await req.decide('bob', 'approve', bobSig, 'SN-BOB', eccVerify)
    expect(status2).toBe(STATUS.APPROVED)

    // Step 4: 验证审批记录
    expect(req.decisions).toHaveLength(2)
    expect(req.decisions[0].approverId).toBe('alice')
    expect(req.decisions[1].approverId).toBe('bob')
  })
})

// ── 场景 2: 数字遗产完整流程 ──────────────────────────────────────────────────

describe('数字遗产完整流程', () => {
  it('登记 → 触发 → 两人解锁', async () => {
    // Step 1: 登记资产
    const asset = new DigitalAsset({
      id: 'asset-e2e-001',
      ownerId: 'owner-alice',
      name: '以太坊钱包',
      description: '主钱包私钥',
      timelockDays: 180,
      threshold: 2,
      beneficiaries: [
        { id: 'ben-bob', pubKey: 'PK_BOB' },
        { id: 'ben-carol', pubKey: 'PK_CAROL' },
        { id: 'ben-dave', pubKey: 'PK_DAVE' },
      ],
    })

    const assetKeyHex = '0123456789abcdef'.repeat(4)  // 32 bytes

    // 使用真实 UKEY mock 加密
    const encryptFn = async (pubKey, plaintext) => {
      return await encryptForSession(pubKey, plaintext)
    }

    await registerAsset(asset, assetKeyHex, encryptFn)
    expect(asset.encryptedShares).toHaveLength(3)

    // Step 2: 触发时间锁
    asset.status = ASSET_STATUS.TRIGGERED

    // Step 3: 受益人解密各自的分片
    await verifyPIN('123456')
    const decryptedShares = []
    for (const share of asset.encryptedShares.slice(0, 2)) {
      const plaintext = await decryptForSession(share.encSessionKey, share.encData)
      decryptedShares.push({ beneficiaryId: share.beneficiaryId, decryptedShare: plaintext })
    }

    // Step 4: 恢复密钥
    const recovered = unlockAsset(asset, decryptedShares)
    expect(recovered).toBe(assetKeyHex)
    expect(asset.status).toBe(ASSET_STATUS.UNLOCKED)
  })
})
