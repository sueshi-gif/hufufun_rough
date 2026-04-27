/**
 * tests/sign-in.spec.js
 * Level 1: 登录页面测试
 *
 * 学习目标：
 *   - 理解 Playwright 基础 API（goto, fill, click, expect）
 *   - 学习如何 mock 网络请求（route）
 *   - 掌握页面状态断言
 */
import { test, expect, withPinError } from './fixtures.js'

// ── Level 1a: 页面加载 ────────────────────────────────────────────────────────

test.describe('登录页面加载', () => {
  test('显示品牌名称', async ({ page }) => {
    await page.goto('/sign-in.html')
    await expect(page.locator('.brand-title')).toContainText('HuFuDun')
  })

  test('显示 UKEY 状态检测', async ({ page }) => {
    await page.goto('/sign-in.html')
    await expect(page.locator('#statusText')).toBeVisible()
  })

  test('UKEY 连接后显示序列号', async ({ page }) => {
    await page.goto('/sign-in.html')
    // 等待 detectUKey 执行
    await expect(page.locator('#snDisplay')).toContainText('MOCK-SN-TEST001', { timeout: 5000 })
  })

  test('UKEY 连接后按钮可用', async ({ page }) => {
    await page.goto('/sign-in.html')
    await expect(page.locator('#submitBtn')).toBeEnabled({ timeout: 5000 })
  })
})

// ── Level 1b: PIN 验证流程 ────────────────────────────────────────────────────

test.describe('PIN 验证', () => {
  test('正确 PIN 跳转到 dashboard', async ({ page }) => {
    await page.goto('/sign-in.html')
    await page.waitForFunction(() => !document.getElementById('submitBtn').disabled)

    await page.fill('#pin', '123456')
    await page.click('#submitBtn')

    await expect(page).toHaveURL(/dashboard\.html/, { timeout: 5000 })
  })

  test('错误 PIN 显示错误信息', async ({ page }) => {
    await withPinError(page)
    await page.goto('/sign-in.html')
    await page.waitForFunction(() => !document.getElementById('submitBtn').disabled)

    await page.fill('#pin', 'wrong')
    await page.click('#submitBtn')

    await expect(page.locator('#errorMsg')).toBeVisible()
    await expect(page.locator('#errorMsg')).toContainText('PIN')
  })

  test('错误 PIN 后按钮恢复可用', async ({ page }) => {
    await withPinError(page)
    await page.goto('/sign-in.html')
    await page.waitForFunction(() => !document.getElementById('submitBtn').disabled)

    await page.fill('#pin', 'wrong')
    await page.click('#submitBtn')

    await expect(page.locator('#submitBtn')).toBeEnabled({ timeout: 3000 })
  })

  test('空 PIN 不提交', async ({ page }) => {
    await page.goto('/sign-in.html')
    await page.waitForFunction(() => !document.getElementById('submitBtn').disabled)
    await page.click('#submitBtn')
    // HTML5 required 阻止提交，URL 不变
    await expect(page).toHaveURL(/sign-in\.html/)
  })
})

// ── Level 1c: 移动端适配 ──────────────────────────────────────────────────────

test.describe('移动端布局', () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test('卡片宽度不超出屏幕', async ({ page }) => {
    await page.goto('/sign-in.html')
    const card = page.locator('.card')
    const box = await card.boundingBox()
    expect(box.width).toBeLessThanOrEqual(375)
  })
})
