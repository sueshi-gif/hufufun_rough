/**
 * src/digital-legacy.js
 * 数字遗产模块：资产登记、时间锁、存活打卡、多方解锁
 *
 * 依赖:
 *   - shamir.js (splitHex / recoverHex)
 *   - ukey-client.js (encryptForSession / decryptForSession / eccSign)
 */
import { splitHex, recoverHex } from './shamir.js'

export const ASSET_STATUS = {
  ACTIVE: 'active',       // 正常，时间锁未触发
  TRIGGERED: 'triggered', // 时间锁已触发，等待解锁
  UNLOCKED: 'unlocked',   // 已解锁
}

export class DigitalAsset {
  /**
   * @param {object} opts
   * @param {string} opts.id
   * @param {string} opts.ownerId
   * @param {string} opts.name
   * @param {string} opts.description
   * @param {number} opts.timelockDays  — 无打卡多少天后触发
   * @param {number} opts.threshold     — 解锁需要几份分片
   * @param {Array<{id:string, pubKey:string}>} opts.beneficiaries
   */
  constructor({ id, ownerId, name, description, timelockDays, threshold, beneficiaries }) {
    this.id = id
    this.ownerId = ownerId
    this.name = name
    this.description = description
    this.timelockDays = timelockDays
    this.threshold = threshold
    this.beneficiaries = beneficiaries
    this.status = ASSET_STATUS.ACTIVE
    this.encryptedShares = []   // [{beneficiaryId, encSessionKey, encData}]
    this.lastCheckin = Date.now()
    this.createdAt = Date.now()
    this.unlockLog = []
  }

  isTimelockExpired() {
    const elapsed = Date.now() - this.lastCheckin
    return elapsed > this.timelockDays * 24 * 60 * 60 * 1000
  }

  checkin(signature) {
    if (this.status !== ASSET_STATUS.ACTIVE) throw new Error('资产已触发或已解锁')
    this.lastCheckin = Date.now()
    this.unlockLog.push({ type: 'checkin', at: Date.now(), signature })
  }

  trigger() {
    if (this.status !== ASSET_STATUS.ACTIVE) throw new Error('资产状态异常')
    this.status = ASSET_STATUS.TRIGGERED
  }

  toJSON() {
    return {
      id: this.id,
      ownerId: this.ownerId,
      name: this.name,
      description: this.description,
      timelockDays: this.timelockDays,
      threshold: this.threshold,
      beneficiaries: this.beneficiaries.map(b => ({ id: b.id })),
      status: this.status,
      lastCheckin: this.lastCheckin,
      createdAt: this.createdAt,
    }
  }
}

/**
 * 登记资产：对 assetKey 做 Shamir 分片，每份用受益人公钥加密
 *
 * @param {DigitalAsset} asset
 * @param {string} assetKeyHex  — 资产密钥（hex）
 * @param {Function} encryptFn  — async (pubKey, plaintext) => {encSessionKey, encData}
 */
export async function registerAsset(asset, assetKeyHex, encryptFn) {
  const shares = splitHex(assetKeyHex, asset.threshold, asset.beneficiaries.length)
  const encryptedShares = []

  for (let i = 0; i < asset.beneficiaries.length; i++) {
    const b = asset.beneficiaries[i]
    const { encSessionKey, encData } = await encryptFn(b.pubKey, shares[i].y)
    encryptedShares.push({
      beneficiaryId: b.id,
      shareX: shares[i].x,
      encSessionKey,
      encData,
    })
  }

  asset.encryptedShares = encryptedShares
  return asset
}

/**
 * 多方解锁：每位受益人提供解密后的分片，达到阈值后恢复密钥
 *
 * @param {DigitalAsset} asset
 * @param {Array<{beneficiaryId:string, decryptedShare:string}>} submissions
 * @returns {string} assetKeyHex
 */
export function unlockAsset(asset, submissions) {
  if (asset.status !== ASSET_STATUS.TRIGGERED) throw new Error('时间锁尚未触发')
  if (submissions.length < asset.threshold) {
    throw new Error(`需要至少 ${asset.threshold} 份分片，当前 ${submissions.length} 份`)
  }

  const shareMap = new Map(asset.encryptedShares.map(s => [s.beneficiaryId, s.shareX]))
  const hexShares = submissions.map(s => {
    const x = shareMap.get(s.beneficiaryId)
    if (x === undefined) throw new Error(`未知受益人: ${s.beneficiaryId}`)
    return { x, y: s.decryptedShare }
  })

  const recovered = recoverHex(hexShares)
  asset.status = ASSET_STATUS.UNLOCKED
  asset.unlockLog.push({ type: 'unlock', at: Date.now(), beneficiaries: submissions.map(s => s.beneficiaryId) })
  return recovered
}

/**
 * 内存存储的资产管理器
 */
export class LegacyManager {
  constructor() {
    this._assets = new Map()
  }

  add(asset) {
    this._assets.set(asset.id, asset)
    return asset
  }

  get(id) {
    return this._assets.get(id) ?? null
  }

  list(ownerId) {
    return Array.from(this._assets.values()).filter(a => a.ownerId === ownerId)
  }

  checkExpired() {
    const triggered = []
    for (const asset of this._assets.values()) {
      if (asset.status === ASSET_STATUS.ACTIVE && asset.isTimelockExpired()) {
        asset.trigger()
        triggered.push(asset)
      }
    }
    return triggered
  }
}
