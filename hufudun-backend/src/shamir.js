/**
 * src/shamir.js
 * Shamir 秘密共享 — GF(256) 域实现
 * 纯 JS，无外部依赖，无需 UKEY 硬件
 *
 * 用法:
 *   const shares = splitSecret(secret, threshold, total)
 *   const recovered = recoverSecret(shares.slice(0, threshold))
 */

// GF(256) 运算表（x^8 + x^4 + x^3 + x + 1，AES 多项式）
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)

;(function buildTables() {
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x = x << 1
    if (x & 0x100) x ^= 0x11b
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]
})()

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return GF_EXP[(GF_LOG[a] + GF_LOG[b]) % 255]
}

function gfDiv(a, b) {
  if (b === 0) throw new Error('GF除零')
  if (a === 0) return 0
  return GF_EXP[(GF_LOG[a] - GF_LOG[b] + 255) % 255]
}

function gfPow(x, power) {
  return GF_EXP[(GF_LOG[x] * power) % 255]
}

// 在 GF(256) 上对 x 求多项式值
function evalPoly(poly, x) {
  let out = 0
  for (let i = poly.length - 1; i >= 0; i--) {
    out = poly[i] ^ gfMul(out, x)
  }
  return out
}

/**
 * 将 secret（Uint8Array）拆分为 total 份，threshold 份可恢复
 * 返回: Array<{ x: number, y: Uint8Array }>
 */
export function splitSecret(secret, threshold, total) {
  if (threshold < 2) throw new Error('threshold 至少为 2')
  if (total < threshold) throw new Error('total 必须 >= threshold')
  if (total > 255) throw new Error('total 最多 255')

  const shares = Array.from({ length: total }, (_, i) => ({
    x: i + 1,
    y: new Uint8Array(secret.length),
  }))

  for (let byteIdx = 0; byteIdx < secret.length; byteIdx++) {
    // 随机多项式系数，常数项 = secret[byteIdx]
    const poly = new Uint8Array(threshold)
    poly[0] = secret[byteIdx]
    for (let i = 1; i < threshold; i++) {
      poly[i] = Math.floor(Math.random() * 255) + 1
    }
    for (const share of shares) {
      share.y[byteIdx] = evalPoly(poly, share.x)
    }
  }

  return shares
}

/**
 * 从 shares（至少 threshold 份）恢复 secret
 * shares: Array<{ x: number, y: Uint8Array }>
 */
export function recoverSecret(shares) {
  if (shares.length < 2) throw new Error('至少需要 2 份')
  const len = shares[0].y.length
  const secret = new Uint8Array(len)

  for (let byteIdx = 0; byteIdx < len; byteIdx++) {
    // Lagrange 插值，求 f(0)
    let value = 0
    for (let i = 0; i < shares.length; i++) {
      let num = shares[i].y[byteIdx]
      let den = 1
      for (let j = 0; j < shares.length; j++) {
        if (i === j) continue
        num = gfMul(num, shares[j].x)
        den = gfMul(den, shares[i].x ^ shares[j].x)
      }
      value ^= gfDiv(num, den)
    }
    secret[byteIdx] = value
  }

  return secret
}

/**
 * 便捷函数：接受 hex string，返回 hex string shares
 */
export function splitHex(hexSecret, threshold, total) {
  const bytes = hexToBytes(hexSecret)
  return splitSecret(bytes, threshold, total).map(s => ({
    x: s.x,
    y: bytesToHex(s.y),
  }))
}

export function recoverHex(hexShares) {
  const shares = hexShares.map(s => ({ x: s.x, y: hexToBytes(s.y) }))
  return bytesToHex(recoverSecret(shares))
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function bytesToHex(bytes) {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
}
