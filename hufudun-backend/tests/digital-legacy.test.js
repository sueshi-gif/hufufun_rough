/**
 * tests/digital-legacy.test.js
 * Level 4: 数字遗产模块测试
 *
 * 学习目标：
 *   - 理解集成测试（多模块协作）
 *   - 学习如何 mock 外部依赖（encryptFn）
 *   - 掌握时间锁测试
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  DigitalAsset,
  LegacyManager,
  ASSET_STATUS,
  registerAsset,
  unlockAsset,
} from '../src/digital-legacy.js'

// mock 加密函数（不需要真实 UKEY）
const mockEncrypt = async (pubKey, plaintext) => ({
  encSessionKey: `KEY:${pubKey}`,
  encData: `ENC:${plaintext}`,
})

function makeAsset(overrides = {}) {
  return new DigitalAsset({
    id: 'asset-001',
    ownerId: 'owner-1',
    name: '比特币钱包',
    description: '主钱包私钥',
    timelockDays: 180,
    threshold: 2,
    beneficiaries: [
      { id: 'ben-1', pubKey: 'PK1' },
      { id: 'ben-2', pubKey: 'PK2' },
      { id: 'ben-3', pubKey: 'PK3' },
    ],
    ...overrides,
  })
}

// ── Level 4a: 资产登记 ────────────────────────────────────────────────────────

describe('资产登记', () => {
  it('登记后生成加密分片', async () => {
    const asset = makeAsset()
    const keyHex = 'deadbeef'.repeat(8)  // 32 bytes
    await registerAsset(asset, keyHex, mockEncrypt)

    expect(asset.encryptedShares).toHaveLength(3)
    asset.encryptedShares.forEach(s => {
      expect(s.beneficiaryId).toBeTruthy()
      expect(s.encSessionKey).toBeTruthy()
      expect(s.encData).toBeTruthy()
    })
  })

  it('每个受益人有独立的加密分片', async () => {
    const asset = makeAsset()
    await registerAsset(asset, 'aabbccdd'.repeat(8), mockEncrypt)

    const ids = asset.encryptedShares.map(s => s.beneficiaryId)
    expect(new Set(ids).size).toBe(3)
  })
})

// ── Level 4b: 存活打卡 ────────────────────────────────────────────────────────

describe('存活打卡', () => {
  it('打卡重置时间锁', () => {
    vi.useFakeTimers()
    const asset = makeAsset()
    const before = asset.lastCheckin

    vi.advanceTimersByTime(1000)
    asset.checkin('mock-sig')

    expect(asset.lastCheckin).toBeGreaterThan(before)
    vi.useRealTimers()
  })

  it('已触发的资产不能打卡', () => {
    const asset = makeAsset()
    asset.status = ASSET_STATUS.TRIGGERED
    expect(() => asset.checkin('sig')).toThrow('资产已触发或已解锁')
  })
})

// ── Level 4c: 时间锁 ──────────────────────────────────────────────────────────

describe('时间锁', () => {
  it('未到期时 isTimelockExpired 返回 false', () => {
    const asset = makeAsset({ timelockDays: 180 })
    expect(asset.isTimelockExpired()).toBe(false)
  })

  it('到期后 isTimelockExpired 返回 true', () => {
    vi.useFakeTimers()
    const asset = makeAsset({ timelockDays: 1 })
    vi.advanceTimersByTime(2 * 24 * 60 * 60 * 1000)
    expect(asset.isTimelockExpired()).toBe(true)
    vi.useRealTimers()
  })

  it('LegacyManager.checkExpired 触发到期资产', () => {
    vi.useFakeTimers()
    const manager = new LegacyManager()
    const asset = makeAsset({ timelockDays: 1 })
    manager.add(asset)

    vi.advanceTimersByTime(2 * 24 * 60 * 60 * 1000)
    const triggered = manager.checkExpired()

    expect(triggered).toHaveLength(1)
    expect(triggered[0].status).toBe(ASSET_STATUS.TRIGGERED)
    vi.useRealTimers()
  })
})

// ── Level 4d: 多方解锁 ────────────────────────────────────────────────────────

describe('多方解锁', () => {
  it('达到阈值后恢复密钥', async () => {
    const asset = makeAsset()
    const keyHex = 'cafebabe'.repeat(8)
    await registerAsset(asset, keyHex, mockEncrypt)
    asset.status = ASSET_STATUS.TRIGGERED

    // 模拟受益人解密分片（mock 解密：去掉 ENC: 前缀）
    const submissions = asset.encryptedShares.slice(0, 2).map(s => ({
      beneficiaryId: s.beneficiaryId,
      decryptedShare: s.encData.replace('ENC:', ''),
    }))

    const recovered = unlockAsset(asset, submissions)
    expect(recovered).toBe(keyHex)
    expect(asset.status).toBe(ASSET_STATUS.UNLOCKED)
  })

  it('未触发时不能解锁', async () => {
    const asset = makeAsset()
    await registerAsset(asset, 'aabb'.repeat(16), mockEncrypt)

    expect(() => unlockAsset(asset, [])).toThrow('时间锁尚未触发')
  })

  it('分片不足时抛出错误', async () => {
    const asset = makeAsset()
    await registerAsset(asset, 'aabb'.repeat(16), mockEncrypt)
    asset.status = ASSET_STATUS.TRIGGERED

    expect(() => unlockAsset(asset, [{ beneficiaryId: 'ben-1', decryptedShare: 'x' }]))
      .toThrow('需要至少 2 份分片')
  })

  it('未知受益人 ID 抛出错误', async () => {
    const asset = makeAsset()
    await registerAsset(asset, 'aabb'.repeat(16), mockEncrypt)
    asset.status = ASSET_STATUS.TRIGGERED

    expect(() => unlockAsset(asset, [
      { beneficiaryId: 'unknown', decryptedShare: 'x' },
      { beneficiaryId: 'ben-1', decryptedShare: 'y' },
    ])).toThrow('未知受益人')
  })
})

// ── Level 4e: LegacyManager ───────────────────────────────────────────────────

describe('LegacyManager', () => {
  let manager

  beforeEach(() => {
    manager = new LegacyManager()
  })

  it('添加并获取资产', () => {
    const asset = makeAsset()
    manager.add(asset)
    expect(manager.get('asset-001')).toBe(asset)
  })

  it('按 ownerId 过滤资产', () => {
    manager.add(makeAsset({ id: 'a1', ownerId: 'owner-1' }))
    manager.add(makeAsset({ id: 'a2', ownerId: 'owner-2' }))
    manager.add(makeAsset({ id: 'a3', ownerId: 'owner-1' }))

    expect(manager.list('owner-1')).toHaveLength(2)
    expect(manager.list('owner-2')).toHaveLength(1)
  })
})
