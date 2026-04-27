/**
 * tests/fixtures.js
 * Playwright 测试夹具：注入 UKEY mock，模拟中间件响应
 *
 * 所有测试通过 import { test, expect } from './fixtures.js' 使用
 * 这样无需真实 UKEY 硬件即可测试所有 UI 流程
 */
import { test as base, expect } from '@playwright/test'

// UKEY mock 响应配置
const MOCK_RESPONSES = {
  GetSerialNumber: { code: 0, msg: 'success', data: { sn: 'MOCK-SN-TEST001' } },
  VerifyUserPIN: { code: 0, msg: 'success', data: {} },
  GetECCSignData: { code: 0, msg: 'success', data: { HashData: 'MOCK_SIGNATURE_BASE64==' } },
  GetECCVerify: { code: 0, msg: 'success', data: { result: true } },
  ExportECCPublicKey: { code: 0, msg: 'success', data: { ECCPublicKey: 'MOCK_ECC_PUBKEY==' } },
  ExportPublicKey: { code: 0, msg: 'success', data: { PublicKey: 'MOCK_SM2_PUBKEY==' } },
  Hash: { code: 0, msg: 'success', data: { data: 'MOCK_SM3_HASH==' } },
  WriteKeyValue: { code: 0, msg: 'success', data: {} },
  GetKeyValue: { code: 0, msg: 'success', data: { Value: 'mock-value' } },
  EncryptForSession: { code: 0, msg: 'success', data: { EncSessionKey: 'MOCK_KEY==', EncPbData: 'MOCK_ENC==' } },
  DecryptForSession: { code: 0, msg: 'success', data: { pbData: 'decrypted-data' } },
}

export const test = base.extend({
  // 自动为每个测试注入 UKEY mock
  page: async ({ page }, use) => {
    // 拦截所有对 127.0.0.1:2300 的请求
    await page.route('http://127.0.0.1:2300/api/**', async (route) => {
      const url = route.request().url()
      const endpoint = url.split('/api/')[1]
      const response = MOCK_RESPONSES[endpoint]

      if (response) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(response),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ code: 9999, msg: `未知接口: ${endpoint}`, data: null }),
        })
      }
    })

    await use(page)
  },

  // 已登录状态的 page（跳过 PIN 验证流程）
  authedPage: async ({ page }, use) => {
    await page.route('http://127.0.0.1:2300/api/**', async (route) => {
      const url = route.request().url()
      const endpoint = url.split('/api/')[1]
      const response = MOCK_RESPONSES[endpoint]
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(response || { code: 9999, msg: 'unknown', data: null }),
      })
    })

    // 注入已登录的 sessionStorage
    await page.addInitScript(() => {
      sessionStorage.setItem('ukey_verified', '1')
      sessionStorage.setItem('ukey_sn', 'SN: MOCK-SN-TEST001')
    })

    await use(page)
  },
})

export { expect }

// 辅助：模拟 PIN 错误的 page
export function withPinError(page) {
  return page.route('http://127.0.0.1:2300/api/VerifyUserPIN', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 9002, msg: 'PIN验证失败，剩余重试次数: 4', data: null }),
    })
  })
}
