/**
 * Mock UKEY 中间件服务器
 * 模拟 http://127.0.0.1:2300/api/ 的所有接口
 * 纯 Node.js 内置模块，无外部依赖
 *
 * 启动: node tests/mock-middleware/server.js
 * 测试中自动启动: 见 tests/mock-middleware/index.js
 */
import { createServer } from 'http'

const state = {
  pinVerified: false,
  serialNumber: 'MOCK-SN-20250426',
  kvStore: {},
  eccPublicKey: 'MOCK_ECC_PUBKEY_BASE64==',
  sm2PublicKey: 'MOCK_SM2_PUBKEY_PEM_BASE64==',
}

function ok(data) { return { code: 0, msg: 'success', data } }
function fail(msg, code = 9001) { return { code, msg, data: null } }

const routes = {
  GetSerialNumber(body) {
    return ok({ sn: state.serialNumber })
  },

  VerifyUserPIN({ UserPIN }) {
    if (UserPIN === '123456' || UserPIN === 'test1234') {
      state.pinVerified = true
      return ok({})
    }
    return fail('PIN验证失败，剩余重试次数: 4', 9002)
  },

  GetECCSignData({ pbData }) {
    if (!state.pinVerified) return fail('请先验证PIN')
    const sig = Buffer.from(pbData + ':MOCK_SIG').toString('base64')
    return ok({ HashData: sig })
  },

  GetECCVerify({ pbData, pbSignature }) {
    const expected = Buffer.from(pbData + ':MOCK_SIG').toString('base64')
    return pbSignature === expected ? ok({ result: true }) : fail('验签失败')
  },

  ExportECCPublicKey() {
    return ok({ ECCPublicKey: state.eccPublicKey })
  },

  ExportPublicKey() {
    return ok({ PublicKey: state.sm2PublicKey })
  },

  Hash({ data }) {
    return ok({ data: Buffer.from('SM3:' + data).toString('base64') })
  },

  WriteKeyValue({ Key, Value }) {
    if (!state.pinVerified) return fail('请先验证PIN')
    state.kvStore[Key] = Value
    return ok({})
  },

  GetKeyValue({ Key }) {
    if (!(Key in state.kvStore)) return fail('Key不存在')
    return ok({ Value: state.kvStore[Key] })
  },

  DeleteKey({ Key }) {
    delete state.kvStore[Key]
    return ok({})
  },

  ListKey() {
    return ok(Object.keys(state.kvStore))
  },

  EncryptForSession({ pbData }) {
    const enc = Buffer.from('ENC:' + pbData).toString('base64')
    const key = Buffer.from('WRAPPED_KEY').toString('base64')
    return ok({ EncSessionKey: key, EncPbData: enc })
  },

  DecryptForSession({ pbEncData }) {
    if (!state.pinVerified) return fail('请先验证PIN')
    const decoded = Buffer.from(pbEncData, 'base64').toString()
    if (!decoded.startsWith('ENC:')) return fail('解密失败')
    return ok({ pbData: decoded.slice(4) })
  },

  GenRandom({ length }) {
    return ok({ data: Buffer.alloc(length || 32).fill(0xAB).toString('hex') })
  },

  EnumContainerList() {
    return ok({ container: ['AnDangECCContainer'] })
  },

  __reset() {
    state.pinVerified = false
    state.kvStore = {}
    return ok({})
  },
}

export const server = createServer((req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  const endpoint = req.url.replace('/api/', '')
  let body = ''
  req.on('data', chunk => { body += chunk })
  req.on('end', () => {
    const parsed = body ? JSON.parse(body) : {}
    const handler = routes[endpoint]
    const result = handler ? handler(parsed) : fail(`未知接口: ${endpoint}`, 9999)
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(result))
  })
})

export { routes, state }

const PORT = process.env.MOCK_PORT || 23001

if (process.argv[1] === new URL(import.meta.url).pathname) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Mock UKEY middleware running on http://127.0.0.1:${PORT}/api/`)
  })
}
