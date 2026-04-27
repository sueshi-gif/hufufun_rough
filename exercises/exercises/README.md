# SKF + JavaScript 密码学前端练习

## 背景

我们最终目标：用 JavaScript 在前端调用 SKF 智能密码钥匙的功能（SM2签名、SM4加密等）。
这些练习从 JS 基础到密码学实践，一步步推进。

## 练习列表

| # | 练习 | 主题 | 难度 |
|---|------|------|------|
| 1 | JS 异步基础 | async/await, Promise, 回调 | ⭐ |
| 2 | JS 模块化 | ES Module, import/export | ⭐ |
| 3 | ArrayBuffer 与十六进制 | 二进制数据处理 | ⭐⭐ |
| 4 | SHA-256/SHA-512 哈希 | Web Crypto API 入门 | ⭐⭐ |
| 5 | AES-GCM 加解密 | 对称加密实践 | ⭐⭐ |
| 6 | RSA 签名与验签 | 非对称签名实践 | ⭐⭐⭐ |
| 7 | SM3 哈希 (sm-crypto) | 国密算法入门 | ⭐⭐ |
| 8 | SM2 签名验签 (sm-crypto) | 国密非对称加密 | ⭐⭐⭐ |
| 9 | SM4 加解密 (sm-crypto) | 国密对称加密 | ⭐⭐ |
| 10 | PEM 证书解析 | X.509 证书基础 | ⭐⭐⭐ |
| 11 | 模拟 SKF PIN 认证流程 | 综合练习 | ⭐⭐⭐ |

## 需要了解的 JS 密码学库

| 库 | 用途 | 安装 |
|----|------|------|
| Web Crypto API | 浏览器内置，支持 RSA/AES/SHA/ECDSA | 无需安装 |
| sm-crypto | 国密 SM2/SM3/SM4 纯 JS 实现 | `npm install sm-crypto` |
| node-forge | 通用密码学库（RSA, X.509, PEM） | `npm install node-forge` |

## 运行方式

每个练习文件夹内有 `index.html`，直接浏览器打开即可（无需服务器）。
需要 npm 的练习会标注。

## 对应 SKF C API 的 JS 等价关系

| SKF C 函数 | JS 等价操作 | 用到的库 |
|------------|------------|---------|
| SKF_Digest (SM3) | sm3() | sm-crypto |
| SKF_Encrypt/Decrypt (SM4) | sm4.encrypt/decrypt() | sm-crypto |
| SKF_ECCSignData (SM2) | sm2.doSignature() | sm-crypto |
| SKF_ECCVerify (SM2) | sm2.doVerifySignature() | sm-crypto |
| SKF_RSASignData | subtle.sign() | Web Crypto API |
| SKF_ExportCertificate | forge.pki.certificateFromPem() | node-forge |
