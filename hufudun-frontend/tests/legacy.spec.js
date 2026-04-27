/**
 * tests/legacy.spec.js
 * Level 4: 数字遗产页面测试
 *
 * 学习目标：
 *   - 理解数据展示测试（资产列表、受益人）
 *   - 学习如何测试 SVG 动画元素
 *   - 掌握完整页面流程测试
 */
import { test, expect } from './fixtures.js'

test.describe('数字遗产页面', () => {
  test('显示资产列表', async ({ authedPage: page }) => {
    await page.goto('/legacy.html')
    await expect(page.locator('.asset-name')).toContainText('比特币钱包私钥')
  })

  test('显示受益人列表', async ({ authedPage: page }) => {
    await page.goto('/legacy.html')
    const items = page.locator('.beneficiary-item')
    await expect(items).toHaveCount(3)
  })

  test('显示时间锁环形图', async ({ authedPage: page }) => {
    await page.goto('/legacy.html')
    await expect(page.locator('.timelock-ring')).toBeVisible()
    await expect(page.locator('.ring-text')).toContainText('142')
  })

  test('打卡按钮触发签名', async ({ authedPage: page }) => {
    await page.goto('/legacy.html')
    const btn = page.locator('.action-btn').first()
    await btn.click()
    await expect(btn).toContainText('打卡成功', { timeout: 3000 })
  })

  test('添加资产卡片可点击', async ({ authedPage: page }) => {
    await page.goto('/legacy.html')
    await expect(page.locator('.add-card')).toBeVisible()
    await expect(page.locator('.add-text')).toContainText('登记新数字资产')
  })
})

// ── Level 4b: 视觉回归测试 ────────────────────────────────────────────────────

test.describe('视觉一致性', () => {
  test('遗产页面截图对比', async ({ authedPage: page }) => {
    await page.goto('/legacy.html')
    await expect(page).toHaveScreenshot('legacy-page.png', {
      maxDiffPixelRatio: 0.02,
    })
  })
})
