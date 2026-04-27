/**
 * 虎符盾后端 API 服务
 * Express + 内存存储（生产环境应替换为数据库）
 */
import express from 'express'
import cors from 'cors'
import {
  getSerialNumber, verifyPIN, eccSign, eccVerify,
  exportECCPublicKey, exportPubKey, sm3Hash,
  encryptForSession, decryptForSession,
  kvWrite, kvRead, kvDelete, kvList, genRandom,
  UKeyError
} from './ukey-client.js'
import { ApprovalRequest, ApprovalManager, STATUS } from './approval-core.js'
import { DigitalAsset, LegacyManager, ASSET_STATUS, registerAsset, unlockAsset } from './digital-legacy.js'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

// ── UKEY 硬件接口代理 ─────────────────────────────────────────────────────────

const ukeyRouter = express.Router()

ukeyRouter.get('/serial', async (req, res) => {
  try {
    const sn = await getSerialNumber()
    res.json({ code: 0, data: { sn } })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

ukeyRouter.post('/verify-pin', async (req, res) => {
  try {
    await verifyPIN(req.body.pin)
    res.json({ code: 0, msg: 'success' })
  } catch (err) {
    res.json({ code: err.code || 9002, msg: err.message })
  }
})

ukeyRouter.post('/sign', async (req, res) => {
  try {
    const sig = await eccSign(req.body.data)
    res.json({ code: 0, data: { signature: sig } })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

ukeyRouter.post('/verify', async (req, res) => {
  try {
    const result = await eccVerify(req.body.data, req.body.signature)
    res.json({ code: 0, data: { valid: result } })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

ukeyRouter.get('/pubkey', async (req, res) => {
  try {
    const key = await exportECCPublicKey()
    res.json({ code: 0, data: { pubkey: key } })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

ukeyRouter.post('/hash', async (req, res) => {
  try {
    const hash = await sm3Hash(req.body.data)
    res.json({ code: 0, data: { hash } })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

ukeyRouter.post('/encrypt', async (req, res) => {
  try {
    const { encSessionKey, encData } = await encryptForSession(req.body.pubKey, req.body.plaintext)
    res.json({ code: 0, data: { encSessionKey, encData } })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

ukeyRouter.post('/decrypt', async (req, res) => {
  try {
    const data = await decryptForSession(req.body.encSessionKey, req.body.encData)
    res.json({ code: 0, data: { plaintext: data } })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

ukeyRouter.post('/kv-write', async (req, res) => {
  try {
    await kvWrite(req.body.key, req.body.value)
    res.json({ code: 0 })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

ukeyRouter.post('/kv-read', async (req, res) => {
  try {
    const value = await kvRead(req.body.key)
    res.json({ code: 0, data: { value } })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

ukeyRouter.get('/random', async (req, res) => {
  try {
    const data = await genRandom(parseInt(req.query.length) || 32)
    res.json({ code: 0, data: { random: data } })
  } catch (err) {
    res.json({ code: err.code || 9001, msg: err.message })
  }
})

app.use('/api/ukey', ukeyRouter)

// ── 审批模块 ──────────────────────────────────────────────────────────────────

const approvalMgr = new ApprovalManager()

const approvalRouter = express.Router()

approvalRouter.post('/create', (req, res) => {
  try {
    const reqObj = approvalMgr.create(req.body)
    res.json({ code: 0, data: reqObj.toJSON() })
  } catch (err) {
    res.status(400).json({ code: 400, msg: err.message })
  }
})

approvalRouter.get('/list', (req, res) => {
  res.json({ code: 0, data: approvalMgr.list().map(r => r.toJSON()) })
})

approvalRouter.get('/:id', (req, res) => {
  const reqObj = approvalMgr.get(req.params.id)
  if (!reqObj) return res.status(404).json({ code: 404, msg: '审批不存在' })
  res.json({ code: 0, data: reqObj.toJSON() })
})

approvalRouter.post('/:id/decide', async (req, res) => {
  const reqObj = approvalMgr.get(req.params.id)
  if (!reqObj) return res.status(404).json({ code: 404, msg: '审批不存在' })

  try {
    const status = await reqObj.decide(
      req.body.approverId,
      req.body.decision,
      req.body.signature,
      req.body.ukeySerial,
      async (payload, sig) => {
        // TODO: 真实场景调用 eccVerify，mock 总是返回 true
        return true
      }
    )
    res.json({ code: 0, data: { status, request: reqObj.toJSON() } })
  } catch (err) {
    res.status(400).json({ code: 400, msg: err.message })
  }
})

app.use('/api/approval', approvalRouter)

// ── 数字遗产模块 ──────────────────────────────────────────────────────────────

const legacyMgr = new LegacyManager()

const legacyRouter = express.Router()

legacyRouter.post('/register', async (req, res) => {
  try {
    const { ownerId, name, description, timelockDays, threshold, beneficiaries, assetKeyHex } = req.body
    const asset = new DigitalAsset({
      id: crypto.randomUUID(),
      ownerId, name, description, timelockDays, threshold,
      beneficiaries
    })
    await registerAsset(asset, assetKeyHex, async (pubKey, plaintext) => {
      // 真实场景调用 UKEY 加密
      return { encSessionKey: 'mock-key', encData: 'mock-data' }
    })
    legacyMgr.add(asset)
    res.json({ code: 0, data: asset.toJSON() })
  } catch (err) {
    res.status(400).json({ code: 400, msg: err.message })
  }
})

legacyRouter.get('/list', (req, res) => {
  const ownerId = req.query.ownerId
  const list = ownerId ? legacyMgr.list(ownerId) : Array.from(legacyMgr._assets.values())
  res.json({ code: 0, data: list.map(a => a.toJSON()) })
})

legacyRouter.get('/:id', (req, res) => {
  const asset = legacyMgr.get(req.params.id)
  if (!asset) return res.status(404).json({ code: 404, msg: '资产不存在' })
  res.json({ code: 0, data: asset.toJSON() })
})

legacyRouter.post('/:id/checkin', (req, res) => {
  const asset = legacyMgr.get(req.params.id)
  if (!asset) return res.status(404).json({ code: 404, msg: '资产不存在' })
  try {
    asset.checkin(req.body.signature || 'mock-sig')
    res.json({ code: 0, data: asset.toJSON() })
  } catch (err) {
    res.status(400).json({ code: 400, msg: err.message })
  }
})

legacyRouter.post('/:id/unlock', (req, res) => {
  const asset = legacyMgr.get(req.params.id)
  if (!asset) return res.status(404).json({ code: 404, msg: '资产不存在' })
  try {
    if (asset.status === ASSET_STATUS.ACTIVE && asset.isTimelockExpired()) {
      asset.trigger()
    }
    const key = unlockAsset(asset, req.body.submissions)
    res.json({ code: 0, data: { assetKey: key, asset: asset.toJSON() } })
  } catch (err) {
    res.status(400).json({ code: 400, msg: err.message })
  }
})

app.use('/api/legacy', legacyRouter)

// ── 健康检查 ──────────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({ code: 0, msg: 'ok' })
})

app.listen(PORT, () => {
  console.log(`虎符盾后端 API 服务运行在 http://localhost:${PORT}`)
})
