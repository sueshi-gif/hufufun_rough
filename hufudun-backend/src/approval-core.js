/**
 * src/approval-core.js
 * M-of-N 多方审批状态机
 *
 * 不依赖 UKEY — 签名验证由调用方传入 verifyFn 完成
 * 这样便于单元测试（mock verifyFn）和真实场景（eccVerify）
 */

export const STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  EXPIRED: 'expired',
}

export class ApprovalRequest {
  /**
   * @param {object} opts
   * @param {string} opts.id
   * @param {string} opts.requester
   * @param {string} opts.resource
   * @param {string} opts.action
   * @param {string} opts.reason
   * @param {number} opts.threshold  — M（最少需要几票）
   * @param {string[]} opts.approvers — N 个审批人 ID
   * @param {number} [opts.ttlMs]    — 过期时间（毫秒），默认 10 分钟
   */
  constructor({ id, requester, resource, action, reason, threshold, approvers, ttlMs = 10 * 60 * 1000 }) {
    this.id = id
    this.requester = requester
    this.resource = resource
    this.action = action
    this.reason = reason
    this.threshold = threshold
    this.approvers = approvers
    this.status = STATUS.PENDING
    this.decisions = []   // { approverId, decision, signature, ukeySerial, at }
    this.createdAt = Date.now()
    this.expiresAt = this.createdAt + ttlMs
  }

  isExpired() {
    return Date.now() > this.expiresAt
  }

  approveCount() {
    return this.decisions.filter(d => d.decision === 'approve').length
  }

  rejectCount() {
    return this.decisions.filter(d => d.decision === 'reject').length
  }

  hasDecided(approverId) {
    return this.decisions.some(d => d.approverId === approverId)
  }

  /**
   * 提交审批决定
   * @param {string} approverId
   * @param {'approve'|'reject'} decision
   * @param {string} signature  — SM2 签名（base64）
   * @param {string} ukeySerial — UKEY 序列号
   * @param {Function} verifyFn — async (payload, sig) => boolean
   * @returns {'approved'|'rejected'|'pending'}
   */
  async decide(approverId, decision, signature, ukeySerial, verifyFn) {
    if (this.status !== STATUS.PENDING) throw new Error(`请求已${this.status}，无法再审批`)
    if (this.isExpired()) {
      this.status = STATUS.EXPIRED
      throw new Error('审批请求已过期')
    }
    if (!this.approvers.includes(approverId)) throw new Error('不在审批人列表中')
    if (this.hasDecided(approverId)) throw new Error('已提交过审批意见')
    if (!['approve', 'reject'].includes(decision)) throw new Error('decision 必须是 approve 或 reject')

    // 验证签名
    const payload = this._signPayload(approverId, decision)
    const valid = await verifyFn(payload, signature)
    if (!valid) throw new Error('签名验证失败')

    this.decisions.push({ approverId, decision, signature, ukeySerial, at: Date.now() })

    // 更新状态
    if (this.rejectCount() > this.approvers.length - this.threshold) {
      this.status = STATUS.REJECTED
    } else if (this.approveCount() >= this.threshold) {
      this.status = STATUS.APPROVED
    }

    return this.status
  }

  _signPayload(approverId, decision) {
    return JSON.stringify({
      requestId: this.id,
      approverId,
      decision,
      resource: this.resource,
      action: this.action,
    })
  }

  toJSON() {
    return {
      id: this.id,
      requester: this.requester,
      resource: this.resource,
      action: this.action,
      reason: this.reason,
      threshold: this.threshold,
      approvers: this.approvers,
      status: this.status,
      decisions: this.decisions,
      createdAt: this.createdAt,
      expiresAt: this.expiresAt,
    }
  }
}

/**
 * 内存存储的审批请求管理器
 * 生产环境替换为数据库实现
 */
export class ApprovalManager {
  constructor() {
    this._requests = new Map()
  }

  create(opts) {
    const req = new ApprovalRequest(opts)
    this._requests.set(req.id, req)
    return req
  }

  get(id) {
    return this._requests.get(id) ?? null
  }

  list() {
    return Array.from(this._requests.values())
  }

  delete(id) {
    this._requests.delete(id)
  }
}
