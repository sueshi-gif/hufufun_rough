/**
 * 测试辅助：在测试套件中启动/停止 mock 中间件服务器
 *
 * 用法:
 *   import { startMockServer, stopMockServer, resetMockState } from '../mock-middleware/index.js'
 *
 *   beforeAll(async () => { server = await startMockServer() })
 *   afterAll(async () => { await stopMockServer(server) })
 *   beforeEach(async () => { await resetMockState() })
 */
import { createServer } from 'http'
import { routes, state } from './server.js'

// 每次调用创建新实例，避免多测试文件并发时 EADDRINUSE
export function startMockServer(port = 23001) {
  const server = createServer((req, res) => {
    const endpoint = req.url.replace('/api/', '')
    let body = ''
    req.on('data', chunk => { body += chunk })
    req.on('end', () => {
      const parsed = body ? JSON.parse(body) : {}
      const handler = routes[endpoint]
      const result = handler
        ? handler(parsed)
        : { code: 9999, msg: `未知接口: ${endpoint}`, data: null }
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(result))
    })
  })
  return new Promise((resolve, reject) => {
    server.listen(port, '127.0.0.1', () => resolve(server))
    server.on('error', reject)
  })
}

export function stopMockServer(server) {
  return new Promise((resolve) => server.close(resolve))
}

export async function resetMockState() {
  await fetch('http://127.0.0.1:23001/api/__reset', { method: 'POST' })
}
