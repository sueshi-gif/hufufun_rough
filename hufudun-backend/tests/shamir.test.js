/**
 * tests/shamir.test.js
 * Level 2: Shamir 秘密共享测试
 *
 * 学习目标：
 *   - 理解 (M,N) 门限方案
 *   - 学习纯函数的单元测试（无副作用，无网络）
 *   - 掌握边界条件测试
 */
import { describe, it, expect } from 'vitest'
import { splitSecret, recoverSecret, splitHex, recoverHex } from '../src/shamir.js'

// ── Level 2a: 基础功能 ────────────────────────────────────────────────────────

describe('Shamir 基础功能', () => {
  it('(2,3) 方案：2 份可恢复', () => {
    const secret = new Uint8Array([1, 2, 3, 4, 5])
    const shares = splitSecret(secret, 2, 3)
    expect(shares).toHaveLength(3)

    const recovered = recoverSecret(shares.slice(0, 2))
    expect(recovered).toEqual(secret)
  })

  it('(2,3) 方案：任意 2 份均可恢复', () => {
    const secret = new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF])
    const shares = splitSecret(secret, 2, 3)

    expect(recoverSecret([shares[0], shares[1]])).toEqual(secret)
    expect(recoverSecret([shares[0], shares[2]])).toEqual(secret)
    expect(recoverSecret([shares[1], shares[2]])).toEqual(secret)
  })

  it('(3,5) 方案：3 份可恢复', () => {
    const secret = new Uint8Array(32).fill(0xAB)
    const shares = splitSecret(secret, 3, 5)
    const recovered = recoverSecret([shares[0], shares[2], shares[4]])
    expect(recovered).toEqual(secret)
  })

  it('每次分片结果不同（随机性）', () => {
    const secret = new Uint8Array([1, 2, 3])
    const shares1 = splitSecret(secret, 2, 3)
    const shares2 = splitSecret(secret, 2, 3)
    // 分片值应该不同（极小概率相同）
    const same = shares1[0].y.every((v, i) => v === shares2[0].y[i])
    expect(same).toBe(false)
  })
})

// ── Level 2b: 边界条件 ────────────────────────────────────────────────────────

describe('Shamir 边界条件', () => {
  it('threshold < 2 时抛出错误', () => {
    expect(() => splitSecret(new Uint8Array([1]), 1, 3)).toThrow('threshold 至少为 2')
  })

  it('total < threshold 时抛出错误', () => {
    expect(() => splitSecret(new Uint8Array([1]), 3, 2)).toThrow('total 必须 >= threshold')
  })

  it('total > 255 时抛出错误', () => {
    expect(() => splitSecret(new Uint8Array([1]), 2, 256)).toThrow('total 最多 255')
  })

  it('shares 少于 2 份时恢复失败', () => {
    const shares = splitSecret(new Uint8Array([1, 2]), 2, 3)
    expect(() => recoverSecret([shares[0]])).toThrow('至少需要 2 份')
  })

  it('空 secret 也能处理', () => {
    const secret = new Uint8Array(0)
    const shares = splitSecret(secret, 2, 3)
    const recovered = recoverSecret(shares.slice(0, 2))
    expect(recovered).toEqual(secret)
  })
})

// ── Level 2c: Hex 便捷接口 ────────────────────────────────────────────────────

describe('Shamir Hex 接口', () => {
  it('hex 分片后可以恢复', () => {
    const secretHex = 'deadbeef01234567'
    const shares = splitHex(secretHex, 2, 3)
    expect(shares).toHaveLength(3)
    shares.forEach(s => {
      expect(typeof s.x).toBe('number')
      expect(typeof s.y).toBe('string')
    })

    const recovered = recoverHex(shares.slice(0, 2))
    expect(recovered).toBe(secretHex)
  })

  it('32 字节密钥（256 位）分片恢复', () => {
    const key = 'a'.repeat(64)  // 32 bytes hex
    const shares = splitHex(key, 3, 5)
    const recovered = recoverHex([shares[1], shares[3], shares[4]])
    expect(recovered).toBe(key)
  })
})

// ── Level 2d: 安全性验证 ──────────────────────────────────────────────────────

describe('Shamir 安全性', () => {
  it('不足阈值的分片无法恢复正确密钥', () => {
    const secret = new Uint8Array([0x42, 0x43, 0x44])
    const shares = splitSecret(secret, 3, 5)

    // 只用 2 份（不足 threshold=3）恢复的结果应该是错误的
    const wrong = recoverSecret([shares[0], shares[1]])
    expect(wrong).not.toEqual(secret)
  })
})
