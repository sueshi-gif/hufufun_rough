/**
 * tests/ukey-client.test.js
 * Level 1: UKEY 客户端封装测试
 *
 * 学习目标：
 *   - 理解 mock server 的工作方式
 *   - 学习如何测试 HTTP 客户端
 *   - 掌握 beforeAll/afterAll/beforeEach 生命周期
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { startMockServer, stopMockServer, resetMockState } from './mock-middleware/index.js'
import {
  getSerialNumber,
  verifyPIN,
  eccSign,
  eccVerify,
  exportECCPublicKey,
  sm3Hash,
  kvWrite,
  kvRead,
  kvDelete,
  kvList,
  encryptForSession,
  decryptForSession,
  UKeyError,
} from '../src/ukey-client.js'

let server

beforeAll(async () => {
  server = await startMockServer(23001)
})

afterAll(async () => {
  await stopMockServer(server)
})

beforeEach(async () => {
  await resetMockState()
})

// ── Level 1a: 设备基础接口 ────────────────────────────────────────────────────

describe('设备接口', () => {
  it('获取序列号', async () => {
    const sn = await getSerialNumber()
    expect(sn).toBe('MOCK-SN-20250426')
  })

  it('导出 ECC 公钥', async () => {
    await verifyPIN('123456')
    const pubkey = await exportECCPublicKey()
    expect(typeof pubkey).toBe('string')
    expect(pubkey.length).toBeGreaterThan(0)
  })
})

// ── Level 1b: PIN 验证 ────────────────────────────────────────────────────────

describe('PIN 验证', () => {
  it('正确 PIN 验证成功', async () => {
    await expect(verifyPIN('123456')).resolves.toBeUndefined()
  })

  it('错误 PIN 抛出 UKeyError', async () => {
    await expect(verifyPIN('wrong')).rejects.toThrow(UKeyError)
  })

  it('错误 PIN 包含错误码', async () => {
    try {
      await verifyPIN('wrong')
    } catch (e) {
      expect(e).toBeInstanceOf(UKeyError)
      expect(e.code).toBe(9002)
    }
  })
})

// ── Level 1c: SM2 签名/验签 ───────────────────────────────────────────────────

describe('SM2 签名/验签', () => {
  it('未验证 PIN 时签名失败', async () => {
    await expect(eccSign('hello')).rejects.toThrow(UKeyError)
  })

  it('验证 PIN 后可以签名', async () => {
    await verifyPIN('123456')
    const sig = await eccSign('hello world')
    expect(typeof sig).toBe('string')
    expect(sig.length).toBeGreaterThan(0)
  })

  it('签名后可以验签', async () => {
    await verifyPIN('123456')
    const data = 'test payload'
    const sig = await eccSign(data)
    const valid = await eccVerify(data, sig)
    expect(valid).toBe(true)
  })

  it('篡改数据后验签失败', async () => {
    await verifyPIN('123456')
    const sig = await eccSign('original')
    await expect(eccVerify('tampered', sig)).rejects.toThrow(UKeyError)
  })
})

// ── Level 1d: SM3 哈希 ────────────────────────────────────────────────────────

describe('SM3 哈希', () => {
  it('相同输入产生相同哈希', async () => {
    const h1 = await sm3Hash('hello')
    const h2 = await sm3Hash('hello')
    expect(h1).toBe(h2)
  })

  it('不同输入产生不同哈希', async () => {
    const h1 = await sm3Hash('hello')
    const h2 = await sm3Hash('world')
    expect(h1).not.toBe(h2)
  })
})

// ── Level 1e: 键值对存储 ──────────────────────────────────────────────────────

describe('键值对存储', () => {
  it('写入后可以读取', async () => {
    await verifyPIN('123456')
    await kvWrite('test-key', 'test-value')
    const val = await kvRead('test-key')
    expect(val).toBe('test-value')
  })

  it('读取不存在的 key 抛出错误', async () => {
    await expect(kvRead('nonexistent')).rejects.toThrow(UKeyError)
  })

  it('删除后读取失败', async () => {
    await verifyPIN('123456')
    await kvWrite('del-key', 'val')
    await kvDelete('del-key')
    await expect(kvRead('del-key')).rejects.toThrow(UKeyError)
  })

  it('列出所有 key', async () => {
    await verifyPIN('123456')
    await kvWrite('k1', 'v1')
    await kvWrite('k2', 'v2')
    const keys = await kvList()
    expect(keys).toContain('k1')
    expect(keys).toContain('k2')
  })
})

// ── Level 1f: 会话加解密 ──────────────────────────────────────────────────────

describe('会话加解密（信封加密）', () => {
  it('加密后可以解密', async () => {
    await verifyPIN('123456')
    const plaintext = 'secret data'
    const { encSessionKey, encData } = await encryptForSession('MOCK_PUBKEY', plaintext)
    const decrypted = await decryptForSession(encSessionKey, encData)
    expect(decrypted).toBe(plaintext)
  })

  it('未验证 PIN 时解密失败', async () => {
    const { encSessionKey, encData } = await encryptForSession('MOCK_PUBKEY', 'data')
    await resetMockState()
    await expect(decryptForSession(encSessionKey, encData)).rejects.toThrow(UKeyError)
  })
})
