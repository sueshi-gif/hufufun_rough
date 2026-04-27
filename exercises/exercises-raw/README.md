# SKF + JavaScript 密码学前端练习（无答案版）

## 说明

这是一份**自学练习**，没有现成答案。每个练习会提供：
- 任务描述
- 引导思考的问题
- 相关文档/教程链接
- 需要你自己填写代码的 `// TODO` 区域

遇到困难可以参考隔壁 `exercises/` 目录下的完整版。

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

## 推荐学习资源

### JavaScript 基础
- [MDN - async/await](https://developer.mozilla.org/zh-CN/docs/Learn/JavaScript/Asynchronous/Promises)
- [MDN - ES Modules](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Modules)
- [MDN - ArrayBuffer](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/ArrayBuffer)
- [MDN - TextEncoder](https://developer.mozilla.org/zh-CN/docs/Web/API/TextEncoder)

### Web Crypto API
- [MDN - Web Crypto API](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Crypto_API)
- [Web Crypto API 实用教程](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)
- [MDN - crypto.subtle.digest()](https://developer.mozilla.org/zh-CN/docs/Web/API/SubtleCrypto/digest)
- [MDN - crypto.subtle.encrypt()](https://developer.mozilla.org/zh-CN/docs/Web/API/SubtleCrypto/encrypt)
- [MDN - crypto.subtle.generateKey()](https://developer.mozilla.org/zh-CN/docs/Web/API/SubtleCrypto/generateKey)
- [MDN - crypto.subtle.sign()](https://developer.mozilla.org/zh-CN/docs/Web/API/SubtleCrypto/sign)

### 国密算法
- [sm-crypto GitHub](https://github.com/JuneAndGreen/sm-crypto)
- [sm-crypto npm 文档](https://www.npmjs.com/package/sm-crypto)
- [SM2 国密算法介绍](https://github.com/JuneAndGreen/sm-crypto#sm2)

### 证书与 OpenSSL
- [node-forge GitHub](https://github.com/digitalbazaar/forge)
- [X.509 证书结构图解](https://www.ssl.com/faqs/what-is-an-x-509-certificate/)

## SKF C API 的 JS 等价关系

| SKF C 函数 | JS 等价操作 | 用到的库 |
|------------|------------|---------|
| SKF_Digest (SM3) | ? | ? |
| SKF_Encrypt/Decrypt (SM4) | ? | ? |
| SKF_ECCSignData (SM2) | ? | ? |
| SKF_ECCVerify (SM2) | ? | ? |
| SKF_RSASignData | ? | ? |
| SKF_ExportCertificate | ? | ? |

> 上表的问号需要在完成练习后自己填写。
