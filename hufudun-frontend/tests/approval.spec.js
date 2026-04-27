/**
 * tests/approval.spec.js
 * Level 3: 审批页面测试
 *
 * 学习目标：
 *   - 理解复杂交互测试（按钮状态变化、DOM 更新）
 *   - 学习如何测试 UKEY 签名流程
 *   - 掌握 Toast 通知测试
 */
import { test, expect } from './fixtures.js'

test.describe('审批页面', () => {
  test('显示待审批请求', async ({ authedPage: page }) => {
    await page.goto('/approval.html')
    await expect(page.locator('#req-001')).toBeVisible()
    await expect(page.locator('#req-001 .req-title')).toContainText('删除生产数据库')
  })

  test('显示审批进度条', async ({ authedPage: page }) => {
    await page.goto('/approval.html')
    await expect(page.locator('.progress-bar')).toBeVisible()
    await expect(page.locator('.progress-label')).toContainText('1 / 3')
  })

  test('点击通过触发 UKEY 签名', async ({ authedPage: page }) => {
    await page.goto('/approval.html')
    await page.click('#req-001 .approve-btn')
    // 签名成功后显示 toast
    await expect(page.locator('.toast')).toContainText('签名成功', { timeout: 3000 })
  })

  test('通过后按钮消失，显示已通过标签', async ({ authedPage: page }) => {
    await page.goto('/approval.html')
    await page.click('#req-001 .approve-btn')
    await expect(page.locator('#req-001 .badge-approved')).toBeVisible({ timeout: 3000 })
    await expect(page.locator('#req-001 .btn-row')).not.toBeVisible()
  })

  test('点击拒绝显示已拒绝标签', async ({ authedPage: page }) => {
    await page.goto('/approval.html')
    await page.click('#req-001 .reject-btn')
    await expect(page.locator('#req-001 .badge-rejected')).toBeVisible({ timeout: 3000 })
  })

  test('已通过的请求显示 badge', async ({ authedPage: page }) => {
    await page.goto('/approval.html')
    const approvedCards = page.locator('.badge-approved')
    await expect(approvedCards.first()).toBeVisible()
  })
})
