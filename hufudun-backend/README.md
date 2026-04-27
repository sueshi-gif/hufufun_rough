# 虎符盾 Backend — UKEY JS SDK 调用层

> 基于上海安当 UsbKeyGX 2.0.1 JS SDK 的多方审批与数字遗产核心逻辑

---

## 快速开始

```bash
# 安装依赖
npm install

# 运行所有测试（无需真实 UKEY）
npm test

# 带覆盖率报告
npm run test:coverage

# 可视化测试 UI（推荐学习时使用）
npm run test:ui

# 监听模式（开发时使用）
npm run test:watch
```

---

## 项目结构

```
hufudun-backend/
├── src/
│   ├── ukey-client.js      # UKEY 中间件 HTTP 客户端封装
│   ├── shamir.js           # Shamir 秘密共享（纯 JS，GF256）
│   ├── approval-core.js    # M-of-N 审批状态机
│   └── digital-legacy.js  # 数字遗产：登记/时间锁/解锁
│
├── tests/
│   ├── mock-middleware/
│   │   ├── server.js       # Express mock 服务器（模拟 UKEY 中间件）
│   │   └── index.js        # 测试辅助：启动/停止/重置
│   ├── setup.js            # 全局测试配置
│   ├── ukey-client.test.js # Level 1: UKEY 客户端测试
│   ├── shamir.test.js      # Level 2: Shamir 算法测试
│   ├── approval-core.test.js # Level 3: 审批状态机测试
│   ├── digital-legacy.test.js # Level 4: 数字遗产测试
│   └── integration.test.js # Level 5: 端到端集成测试
│
├── vitest.config.js        # 测试框架配置
└── package.json
```

---

## 测试框架指南

### 为什么选择 Vitest？

- **速度快**：基于 Vite，比 Jest 快 2-10x
- **原生 ESM**：无需 Babel 转换
- **内置覆盖率**：`--coverage` 直接出报告
- **UI 界面**：`--ui` 提供可视化测试浏览器
- **兼容 Jest API**：`describe/it/expect/vi` 完全一致

### Mock 中间件服务器

真实 UKEY 中间件监听 `http://127.0.0.1:2300/api/`，但测试时不需要真实硬件。

`tests/mock-middleware/server.js` 实现了完整的 mock：

```javascript
// 在测试文件中使用
import { startMockServer, stopMockServer, resetMockState } from './mock-middleware/index.js'

let server
beforeAll(async () => { server = await startMockServer(23001) })
afterAll(async () => { await stopMockServer(server) })
beforeEach(async () => { await resetMockState() })  // 每个测试前重置状态
```

**Mock 行为：**
- PIN `123456` 或 `test1234` 验证成功，其他失败
- 签名：`base64(data + ':MOCK_SIG')`
- 加密：`base64('ENC:' + plaintext)`（可逆，便于测试）
- KV 存储：内存 Map，`__reset` 接口清空

### 测试梯度（学习路径）

| Level | 文件 | 难度 | 学习重点 |
|-------|------|------|---------|
| 1 | `ukey-client.test.js` | ⭐ | HTTP mock、生命周期钩子、错误处理 |
| 2 | `shamir.test.js` | ⭐⭐ | 纯函数测试、边界条件、数学验证 |
| 3 | `approval-core.test.js` | ⭐⭐⭐ | 状态机测试、fake timers、mock 函数 |
| 4 | `digital-legacy.test.js` | ⭐⭐⭐ | 集成测试、async mock、时间控制 |
| 5 | `integration.test.js` | ⭐⭐⭐⭐ | 端到端流程、多模块协作 |

### 常用测试命令

```bash
# 只运行某个文件
npx vitest run tests/shamir.test.js

# 只运行某个测试（按名称过滤）
npx vitest run -t "2-of-3"

# 查看覆盖率报告（HTML）
npm run test:coverage
# 然后打开 coverage/index.html

# 调试单个测试
npx vitest run tests/ukey-client.test.js --reporter=verbose
```

### 编写新测试的模板

```javascript
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { startMockServer, stopMockServer, resetMockState } from './mock-middleware/index.js'

let server
beforeAll(async () => { server = await startMockServer(23001) })
afterAll(async () => { await stopMockServer(server) })
beforeEach(async () => { await resetMockState() })

describe('你的模块名', () => {
  it('应该做什么', async () => {
    // Arrange（准备）
    const input = 'test'

    // Act（执行）
    const result = await yourFunction(input)

    // Assert（断言）
    expect(result).toBe('expected')
  })
})
```

---

## 连接真实 UKEY

安装 `AnDang-UKeyGX-2.0.1.8-x64.msi` 后，中间件自动启动在 `127.0.0.1:2300`。

将 `tests/setup.js` 中的环境变量注释掉，或设置：

```bash
UKEY_BASE_URL=http://127.0.0.1:2300/api/ npm test
```

---

## 模块说明

### `src/ukey-client.js`

封装所有 UKEY 中间件 API 调用。通过 `UKEY_BASE_URL` 环境变量切换真实/mock 服务器。

### `src/shamir.js`

GF(256) 域上的 Shamir 秘密共享。无外部依赖，可在浏览器和 Node.js 中运行。

### `src/approval-core.js`

M-of-N 审批状态机。签名验证通过注入 `verifyFn` 实现，便于测试和替换。

### `src/digital-legacy.js`

数字遗产核心逻辑。加密操作通过注入 `encryptFn` 实现，与 UKEY 解耦。
