/**
 * tests/dashboard.spec.js
 * Level 2: 控制台页面测试
 *
 * 学习目标：
 *   - 理解认证守卫测试（未登录重定向）
 *   - 学习如何测试 sessionStorage 状态
 *   - 掌握按钮交互和状态变化测试
 */
import { test, expect } from './fixtures.js'

// ── Level 2a: 认证守卫 ────────────────────────────────────────────────────────

test.describe('认证守卫', () => {
  test('未登录时重定向到 sign-in', async ({ page }) => {
    await page.goto('/dashboard.html')
    await expect(page).toHaveURL(/sign-in\.html/, { timeout: 3000 })
  })
})

// ── Level 2b: 已登录状态 ──────────────────────────────────────────────────────

test.describe('控制台内容', () => {
  test('显示品牌名称', async ({ authedPage: page }) => {
    await page.goto('/dashboard.html')
    await expect(page.locator('.brand')).toContainText('HuFuDun')
  })

  test('显示 UKEY 序列号', async ({ authedPage: page }) => {
    await page.goto('/dashboard.html')
    await expect(page.locator('#snBadge')).toContainText('MOCK-SN-TEST001')
  })

  test('显示待审批列表', async ({ authedPage: page }) => {
    await page.goto('/dashboard.html')
    await expect(page.locator('#pendingList')).toBeVisible()
    const items = page.locator('.pending-item')
    await expect(items).toHaveCount(2)
  })

  test('显示数字遗产统计', async ({ authedPage: page }) => {
    await page.goto('/dashboard.html')
    await expect(page.locator('#assetCount')).toContainText('3')
    await expect(page.locator('#daysLeft')).toContainText('142')
  })
})

// ── Level 2c: 打卡功能 ────────────────────────────────────────────────────────

test.describe('UKEY 打卡', () => {
  test('点击打卡按钮触发签名', async ({ authedPage: page }) => {
    await page.goto('/dashboard.html')
    const btn = page.locator('#checkinBtn')
    await btn.click()
    // 签名成功后按钮文字变化
    await expect(btn).toContainText('打卡成功', { timeout: 3000 })
  })

  test('打卡后按钮恢复', async ({ authedPage: page }) => {
    await page.goto('/dashboard.html')
    const btn = page.locator('#checkinBtn')
    await btn.click()
    await expect(btn).toContainText('打卡成功', { timeout: 3000 })
    await expect(btn).toContainText('UKEY 签名打卡', { timeout: 4000 })
  })
})

// ── Level 2d: 导航 ────────────────────────────────────────────────────────────

test.describe('底部导航', () => {
  test('点击审批导航跳转', async ({ authedPage: page }) => {
    await page.goto('/dashboard.html')
    await page.click('a[href="approval.html"]')
    await expect(page).toHaveURL(/approval\.html/)
  })

  test('点击遗产导航跳转', async ({ authedPage: page }) => {
    await page.goto('/dashboard.html')
    await page.click('a[href="legacy.html"]')
    await expect(page).toHaveURL(/legacy\.html/)
  })
})
