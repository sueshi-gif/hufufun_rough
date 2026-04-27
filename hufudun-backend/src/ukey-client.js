/**
 * src/ukey-client.js
 * 封装对 UKEY 中间件 HTTP API 的所有调用
 * 对应厂商 usbkey.js，但使用 fetch（支持 Node.js 和浏览器）
 *
 * 中间件地址通过环境变量 UKEY_BASE_URL 配置，默认 http://127.0.0.1:2300/api/
 */

const BASE_URL = (typeof process !== 'undefined' && process.env?.UKEY_BASE_URL)
  || 'http://127.0.0.1:2300/api/'

class UKeyError extends Error {
  constructor(msg, code) {
    super(msg)
    this.name = 'UKeyError'
    this.code = code
  }
}

async function call(endpoint, body = null) {
  const res = await fetch(BASE_URL + endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await res.json()
  if (json.code !== 0) {
    throw new UKeyError(json.msg || '未知错误', json.code)
  }
  return json.data
}

// ── 设备 ──────────────────────────────────────────────────────────────────────

export async function getSerialNumber() {
  const data = await call('GetSerialNumber')
  return data.sn
}

export async function getVersion() {
  const data = await call('GetVersion')
  return data
}

export async function enumContainerList() {
  const data = await call('EnumContainerList')
  return data.container ?? []
}

// ── 认证 ──────────────────────────────────────────────────────────────────────

export async function verifyPIN(pin) {
  await call('VerifyUserPIN', { UserPIN: pin })
}

export async function changePIN(pin, newPin) {
  await call('ChangeUserPIN', { UserPIN: pin, UserNewPIN: newPin })
}

// ── SM2 签名/验签 ─────────────────────────────────────────────────────────────

export async function eccSign(pbData) {
  const data = await call('GetECCSignData', { pbData })
  return data.HashData
}

export async function eccVerify(pbData, pbSignature) {
  await call('GetECCVerify', { pbData, pbSignature })
  return true
}

export async function exportECCPublicKey() {
  const data = await call('ExportECCPublicKey')
  return data.ECCPublicKey
}

export async function exportPubKey(algType = 'SM2', useType = 'Sign') {
  const data = await call('ExportPublicKey', { AlgType: algType, UseType: useType })
  return data.PublicKey
}

// ── SM3 哈希 ──────────────────────────────────────────────────────────────────

export async function sm3Hash(data) {
  const result = await call('Hash', { AlgType: 'SM3', data, flag: '1' })
  return result.data ?? result
}

// ── 会话加解密（信封加密）────────────────────────────────────────────────────

export async function encryptForSession(pubKey, plaintext, containerName = 'AnDangECCContainer') {
  const data = await call('EncryptForSession', {
    pemPk8PubKey: pubKey,
    algType: 'sm4-128-ecb',
    pbData: plaintext,
    ContainerName: containerName,
  })
  return { encSessionKey: data.EncSessionKey, encData: data.EncPbData }
}

export async function decryptForSession(encSessionKey, encData, containerName = 'AnDangECCContainer') {
  const data = await call('DecryptForSession', {
    EncryptSessionKey: encSessionKey,
    algType: 'sm4-128-ecb',
    pbEncData: encData,
    ContainerName: containerName,
  })
  return data.pbData
}

// ── 键值对存储 ────────────────────────────────────────────────────────────────

export async function kvWrite(key, value) {
  await call('WriteKeyValue', { Key: key, Value: value })
}

export async function kvRead(key) {
  const data = await call('GetKeyValue', { Key: key })
  return data.Value
}

export async function kvDelete(key) {
  await call('DeleteKey', { Key: key })
}

export async function kvList() {
  const data = await call('ListKey')
  return Array.isArray(data) ? data : []
}

// ── 随机数 ────────────────────────────────────────────────────────────────────

export async function genRandom(length = 32) {
  const data = await call('GenRandom', { length })
  return data.data
}

export { UKeyError }
