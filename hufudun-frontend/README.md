# 虎符盾 Frontend

> 基于 postscript_v1 设计语言的虎符盾前端界面

---

## 快速开始

```bash
# 安装依赖
npm install

# 安装 Playwright 浏览器（首次运行）
npx playwright install chromium

# 运行所有测试（无需真实 UKEY）
npm test

# 可视化测试 UI（推荐学习时使用）
npm run test:ui

# 有头模式（可以看到浏览器）
npm run test:headed

# 查看测试报告
npm run test:report

# 本地预览页面
npm run serve
# 然后打开 http://localhost:3000
```

---

## 项目结构

```
hufudun-frontend/
├── index.html          # 欢迎页（品牌介绍）
├── sign-in.html        # UKEY PIN 登录
├── dashboard.html      # 控制台（审批概览 + 打卡）
├── approval.html       # 审批请求列表
├── legacy.html         # 数字遗产管理
├── js/
│   └── usbkey.js       # 厂商 UKEY 中间件 JS SDK
│
├── tests/
│   ├── fixtures.js         # Playwright 夹具（UKEY mock）
│   ├── sign-in.spec.js     # Level 1: 登录页测试
│   ├── dashboard.spec.js   # Level 2: 控制台测试
│   ├── approval.spec.js    # Level 3: 审批页测试
│   └── legacy.spec.js      # Level 4: 遗产页测试
│
├── playwright.config.js    # 测试框架配置
└── package.json
```

---

## 测试框架指南

### 为什么选择 Playwright？

- **真实浏览器**：Chromium/Firefox/WebKit，不是 jsdom
- **自动等待**：内置智能等待，无需手写 sleep
- **网络拦截**：`page.route()` mock 任意 HTTP 请求
- **截图对比**：内置视觉回归测试
- **UI 模式**：`--ui` 提供可视化测试调试器
- **移动端**：内置设备模拟（Pixel 5、iPhone 等）

### UKEY Mock 机制

真实 UKEY 中间件监听 `http://127.0.0.1:2300/api/`，测试时通过 Playwright 的 `page.route()` 拦截：

```javascript
// tests/fixtures.js 中已配置好
// 所有测试自动 mock UKEY 响应

// 使用方式：
import { test, expect } from './fixtures.js'

test('我的测试', async ({ page }) => {
  // page 已自动 mock UKEY 中间件
  await page.goto('/sign-in.html')
  // ...
})

// 需要已登录状态：
test('需要登录的测试', async ({ authedPage: page }) => {
  // authedPage 已注入 sessionStorage，跳过登录
  await page.goto('/dashboard.html')
  // ...
})
```

**Mock 行为：**
- `GetSerialNumber` → `{ sn: 'MOCK-SN-TEST001' }`
- `VerifyUserPIN` → 总是成功（code: 0）
- `GetECCSignData` → 返回固定签名字符串
- 其他接口 → 返回成功响应

### 测试梯度

| Level | 文件 | 难度 | 学习重点 |
|-------|------|------|---------|
| 1 | `sign-in.spec.js` | ⭐ | 基础 API、网络 mock、表单测试 |
| 2 | `dashboard.spec.js` | ⭐⭐ | 认证守卫、sessionStorage、按钮交互 |
| 3 | `approval.spec.js` | ⭐⭐⭐ | 复杂交互、DOM 变化、Toast 测试 |
| 4 | `legacy.spec.js` | ⭐⭐⭐⭐ | 视觉回归、SVG 测试、完整流程 |

### 常用测试命令

```bash
# 只运行某个文件
npx playwright test tests/sign-in.spec.js

# 只运行某个测试（按名称过滤）
npx playwright test -g "正确 PIN"

# 调试模式（暂停在每个步骤）
npx playwright test --debug

# 生成测试代码（录制操作）
npx playwright codegen http://localhost:3000/sign-in.html

# 更新截图基准
npx playwright test --update-snapshots
```

### 编写新测试的模板

```javascript
import { test, expect } from './fixtures.js'

test.describe('页面名称', () => {
  test('应该做什么', async ({ authedPage: page }) => {
    // 1. 导航到页面
    await page.goto('/your-page.html')

    // 2. 等待元素出现
    await expect(page.locator('.your-element')).toBeVisible()

    // 3. 交互
    await page.click('.your-button')

    // 4. 断言结果
    await expect(page.locator('.result')).toContainText('期望文本')
  })
})
```

---

## 设计系统

继承自 postscript_v1，保持视觉一致性：

| 变量 | 值 | 用途 |
|------|-----|------|
| 背景色 | `#f5f0e8` | 页面背景 |
| 主色调 | `#d4954a` / `#ad9261` | 按钮、强调 |
| 文字色 | `#3d3833` | 主要文字 |
| 次要文字 | `#8c857c` | 描述、标签 |
| 卡片背景 | `rgba(255,255,255,0.92)` | 卡片 |
| 卡片圆角 | `24px` | 卡片 |
| 按钮圆角 | `14px` | 表单按钮 |

---

## 连接真实 UKEY

安装 `AnDang-UKeyGX-2.0.1.8-x64.msi` 后，中间件自动启动在 `127.0.0.1:2300`。

直接用浏览器打开 HTML 文件，或通过 `npm run serve` 启动本地服务器。

测试时如需使用真实 UKEY，在 `tests/fixtures.js` 中注释掉 `page.route(...)` 拦截即可。
