# 密码学基础与 SKF 智能密码钥匙 背景知识

## 一、什么是驱动？驱动是怎么起作用的？

### 1.1 驱动（Driver）是什么？

驱动是一段**让操作系统能够"认识"和"控制"硬件设备**的程序。

打个比方：
- 你买了一个打印机，插上USB，Windows 不认识它 → 打印不了
- 你安装了打印机驱动 → Windows 知道"这是个打印机"，知道怎么给它发指令 → 能打印了

**没有驱动，操作系统不知道硬件是什么，也不知道怎么跟它说话。**

### 1.2 驱动是怎么起作用的？

```
┌─────────────┐     系统调用      ┌──────────────┐    USB协议     ┌──────────────┐
│   你的程序    │ ──────────────→  │   操作系统     │ ────────────→ │  硬件设备     │
│ (test_skf.c) │                  │ (Windows)     │               │ (UKEY)       │
└─────────────┘                  └──────────────┘               └──────────────┘
                                       ↑
                                  ┌──────────────┐
                                  │   驱动程序     │
                                  │ (.sys / .dll) │
                                  └──────────────┘
```

具体流程：
1. **硬件插入** → USB 接口检测到设备，读取设备的 VID/PID（厂商标识）
2. **操作系统查找驱动** → 根据 VID/PID 找到对应的驱动程序加载
3. **应用程序调用 API** → 比如 `SKF_ConnectDev()`
4. **SKF 库（DLL）** → 把你的调用翻译成操作系统能理解的格式
5. **驱动程序** → 把操作系统的指令翻译成 USB 信号
6. **硬件设备** → 收到 USB 信号，执行操作（比如签名），返回结果

### 1.3 SKF 的情况

我们的 SKF UKEY 的调用链是：

```
你的 JS/C 代码
    ↓ 调用
SKF DLL (SKF_usb_ms_22.0520_with_log.dll)  ← 厂商提供的库
    ↓ 调用
操作系统 USB 驱动                              ← Windows 自带或厂商提供
    ↓ USB 通信
UKEY 硬件                                     ← 国信 UKEY 设备
```

所以 `skf_vendor/guoxin/windows/x64/` 下的那个 DLL 就是"SKF 库"，它封装了和 UKEY 通信的底层细节。我们只需要调用它的接口就行。

### 1.4 DLL 是什么？

DLL = Dynamic Link Library（动态链接库），Windows 上的共享代码文件。

- `SKF_usb_ms_22.0520_with_log.dll` 就是一个 DLL
- 它里面包含了所有 SKF 函数（SKF_ConnectDev、SKF_VerifyPIN 等）
- 我们的 C 代码通过 `LoadLibraryA()` 加载它，通过 `GetProcAddress()` 获取函数地址

**在 Linux 上，等价的东西叫 .so 文件（共享对象）。**

---

## 二、什么是密码工具接口？

### 2.1 密码工具接口 = 一套标准化的函数集合

密码工具接口就是**一组标准化的函数**，让开发者不用自己实现复杂的密码算法，直接调用就能完成：
- 加密 / 解密
- 签名 / 验签
- 哈希（摘要）
- 密钥管理
- 证书管理

### 2.2 常见的密码工具接口标准

| 标准 | 来源 | 说明 |
|------|------|------|
| **SKF** | 中国国家密码管理局 | 智能密码钥匙接口标准（我们用的） |
| **PKCS#11** | RSA 实验室 | 国际通用的密码设备接口（HSM、UKEY） |
| **CSP / CNG** | Microsoft | Windows 系统的密码接口 |
| **Web Crypto API** | W3C | 浏览器内置的密码接口 |

### 2.3 SKF 接口长什么样？

看 `skf.h` 头文件，所有函数名以 `SKF_` 开头：

```c
// 设备管理
SKF_EnumDev()          // 枚举（列出）所有连接的设备
SKF_ConnectDev()       // 连接到指定设备
SKF_DisconnectDev()    // 断开连接

// 应用和PIN管理
SKF_OpenApplication()  // 打开一个"应用"（类似文件夹）
SKF_VerifyPIN()        // 验证PIN码（类似输入密码）
SKF_ChangePIN()        // 修改PIN码

// 容器和密钥
SKF_OpenContainer()    // 打开密钥容器
SKF_GenECCKeyPair()    // 生成 SM2 密钥对
SKF_ExportPublicKey()  // 导出公钥

// 签名验签
SKF_ECCSignData()      // SM2 签名
SKF_ECCVerify()        // SM2 验签
SKF_RSASignData()      // RSA 签名

// 加解密
SKF_Encrypt()          // 加密（SM4/AES）
SKF_Decrypt()          // 解密
SKF_Digest()           // 哈希（SM3/SHA）

// 文件操作
SKF_ReadFile()         // 从UKEY读文件
SKF_WriteFile()        // 往UKEY写文件
```

**这些函数就是"密码工具接口"。** 你不需要知道 SM2 算法的数学原理，只要调用 `SKF_ECCSignData()`，UKEY 硬件就帮你完成签名。

### 2.4 OpenSSL 是什么？

OpenSSL 是一个**开源的密码学工具库**，提供了和 SKF 类似的功能，但不依赖硬件：

```
OpenSSL（纯软件实现）
├── 对称加密: AES, DES, SM4
├── 非对称加密: RSA, ECDSA, SM2
├── 哈希: SHA-256, MD5, SM3
├── 证书: X.509 解析、生成
└── SSL/TLS: HTTPS 通信加密

SKF（硬件实现）
├── 对称加密: SM4, AES（在UKEY芯片内运算）
├── 非对称加密: SM2, RSA（在UKEY芯片内运算）
├── 哈希: SM3（在UKEY芯片内运算）
├── 密钥存储: 私钥永远不离开UKEY
└── PIN保护: 暴力破解会锁死
```

**核心区别：SKF 的密码运算在硬件芯片内完成，私钥永远不暴露给电脑。** 这比纯软件实现（OpenSSL）安全得多。

---

## 三、如何简单实现安全机制？

### 3.1 常见的安全机制

| 安全需求 | 解决方案 | 使用的算法 |
|---------|---------|-----------|
| 数据保密 | 加密 | SM4 / AES |
| 数据完整 | 哈希 + 签名 | SM3 + SM2 |
| 身份认证 | 数字签名 | SM2 / RSA |
| 密码存储 | 加盐哈希 | SM3 / SHA-256 + Salt |
| 通信安全 | TLS/SSL | RSA + AES |

### 3.2 加密（保证数据不被偷看）

```
明文 "我的密码是123456"
    ↓ SM4加密（用密钥）
密文 "a7b3c9d2e5f1..."
    ↓ 存储或传输
    ↓ SM4解密（用同一密钥）
明文 "我的密码是123456"
```

**对称加密**（SM4/AES）：加密和解密用同一个密钥，速度快。
**非对称加密**（SM2/RSA）：有公钥和私钥，公钥加密、私钥解密（或反过来）。

### 3.3 数字签名（保证数据没被篡改 + 身份认证）

```
发送方：
  原始数据 + 私钥 → 数字签名

接收方：
  原始数据 + 签名 + 公钥 → 验证通过（数据完整 + 确认是发送方签的）
```

这就是 SKF_ECCSignData / SKF_ECCVerify 做的事。

### 3.4 哈希（数据指纹）

```
"Hello" → SM3 → "66c7f0f462ee..."
"Hello!" → SM3 → "a1b2c3d4e5f6..."   （改一个字符，结果完全不同）
```

哈希是**单向的**：不能从哈希值反推出原始数据。

### 3.5 在我们的项目中的实际应用

Postscript 数字遗产平台需要保护用户的敏感数据：

```
用户数据流程：
1. 用户输入敏感数据（银行账号、密码等）
2. 用 SM4 加密数据 → 只有密钥持有者能解密
3. 用 SM2 签名 → 确保数据没被篡改
4. 加密数据存储到 Supabase
5. 继承人获取时：SM2验签 → SM4解密 → 查看原始数据

SKF UKEY 的作用：
- SM4 密钥存储在 UKEY 里（不在电脑内存中）
- SM2 私钥存储在 UKEY 里（签名在硬件内完成）
- PIN 码保护（不知道 PIN 就没法用密钥）
```

---

## 四、密码钥匙（UKEY）是如何被调用的？

### 4.1 UKEY 的内部结构

```
┌────────────────────────────────────┐
│           UKEY 硬件                 │
│                                    │
│  ┌──────────┐  ┌───────────────┐  │
│  │ 安全芯片   │  │  存储空间      │  │
│  │ (密码运算) │  │               │  │
│  │ SM2/SM3/  │  │ 应用: DEFAULT │  │
│  │ SM4/RSA   │  │  ├ 容器: ECC  │  │
│  │           │  │  ├ 容器: RSA  │  │
│  │           │  │  └ 文件: ...  │  │
│  └──────────┘  │               │  │
│                │ 应用: AnDangApp│  │
│  PIN 保护      │  ├ 容器: ECC  │  │
│  (暴力锁死)    │  ├ 容器: RSA  │  │
│                │  └ 文件: ...  │  │
│                └───────────────┘  │
└────────────────────────────────────┘
         ↕ USB 通信
    ┌──────────────┐
    │   电脑        │
    │  你的程序     │
    └──────────────┘
```

### 4.2 调用流程（对照 test_skf.c）

```c
// 第1步：加载厂商DLL
LoadLibraryA("SKF_usb_ms_22.0520_with_log.dll");
SKF_GetFuncList(&g_pFuncList);  // 获取所有函数指针

// 第2步：找到设备并连接
SKF_EnumDev(TRUE, szNameList, &ulSize);  // 列出所有UKEY
SKF_ConnectDev(szNameList, &hDev);       // 连接第一个

// 第3步：打开应用
SKF_OpenApplication(hDev, "AnDangApp", &hApp);

// 第4步：验证PIN（就像输入密码解锁手机）
SKF_VerifyPIN(hApp, USER_TYPE, "12345678", &retry);

// 第5步：打开密钥容器
SKF_OpenContainer(hApp, "AnDangECCContainer", &hCtn);

// 第6步：签名！
SKF_ECCSignData(hCtn, data, dataLen, &sig);

// 第7步：清理
SKF_CloseContainer(hCtn);
SKF_CloseApplication(hApp);
SKF_DisConnectDev(hDev);
```

### 4.3 关键概念对照表

| 概念 | 类比 | SKF 对应 |
|------|------|---------|
| 设备 (Device) | 整个UKEY | DEVHANDLE hDev |
| 应用 (Application) | UKEY里的一个"分区" | HAPPLICATION hApp |
| 容器 (Container) | 存密钥对的地方 | HCONTAINER hCtn |
| PIN | 使用密码（类似手机解锁密码） | SKF_VerifyPIN() |
| 管理员PIN | 超级密码（可以解锁用户PIN） | ADMIN_TYPE |
| 用户PIN | 日常使用密码 | USER_TYPE |
| 签名证书 | 证明"这个公钥是我的"的电子证件 | SKF_ExportCertificate() |

---

## 五、JavaScript 有哪些密码学库？

### 5.1 浏览器端

| 库 | 支持算法 | 是否需要安装 | 说明 |
|----|---------|------------|------|
| **Web Crypto API** | RSA, AES, SHA, ECDSA, HMAC | 浏览器内置 | 功能最强，但不支持国密 |
| **sm-crypto** | SM2, SM3, SM4 | CDN 引入 | 国密算法，纯JS实现 |
| **node-forge** | RSA, AES, SHA, X.509 | CDN 引入 | 证书处理、通用密码学 |
| **crypto-js** | AES, SHA, HMAC, PBKDF2 | CDN 引入 | 简单易用的加解密库 |

### 5.2 Node.js 端（后端）

| 库 | 说明 |
|----|------|
| **crypto** | Node.js 内置，功能强大 |
| **sm-crypto** | 国密算法（SM2/SM3/SM4） |
| **gm-crypto** | 另一个国密库 |
| **ffi-napi** | 调用C语言DLL/SO（可以直接调SKF的DLL！） |

### 5.3 前端直接调用 UKEY 的可能路径

```
方案1: Node.js 后端 (ffi-napi)
  JS 后端 → ffi-napi → 加载 SKF DLL → 调用 SKF 函数 → 返回结果给前端

方案2: WebUSB API (浏览器原生)
  JS 前端 → WebUSB → 直接与 USB 设备通信 → 需要自己实现 SKF 协议

方案3: WebAssembly
  C 代码 → 编译为 WASM → 浏览器加载运行 → 但仍需要 USB 访问权限

方案4: 本地代理服务
  小型 Node.js 服务 → 调用 SKF DLL → 提供 HTTP API → 前端通过 fetch 调用
```

目前最实际的是**方案1**或**方案4**，即用 Node.js 作为中间层调用 SKF DLL。

---

## 六、练习路线建议

```
入门（第1-2周）:
  练习1 (异步) → 练习2 (模块化) → 练习3 (二进制处理)

密码学基础（第3-4周）:
  练习4 (哈希) → 练习5 (AES加密) → 练习6 (RSA签名)

国密算法（第5-6周）:
  练习7 (SM3) → 练习8 (SM2) → 练习9 (SM4)

综合应用（第7-8周）:
  练习10 (证书) → 练习11 (SKF模拟流程)
```

每个练习都是独立的 HTML 文件，浏览器直接打开就能运行。
