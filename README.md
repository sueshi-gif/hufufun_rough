# 虎符盾 UKEY SDK 开发计划

> 基于上海安当 UsbKeyGX 2.0.1 SDK 的系统实现方案

## 架构决策：双路径调用

SDK 提供两种调用路径，各有适用场景：

| 路径 | 技术 | 适用场景 |
|------|------|---------|
| **后端直调** | Python ctypes 加载 DLL/SO | 服务端操作：令牌签名、Shamir 分片加密、SM3 审计链、随机数 |
| **前端中间件** | JavaScript `usbkey.js` 调用 `127.0.0.1:2300` HTTP API | 客户端操作：审批人 PIN 验证、SM2 签名、受益人分片解密 |

**选型理由：**
- 后端 ctypes 直调 DLL：服务端无需安装中间件，性能更好，适合批量操作
- 前端 JS SDK：审批人/受益人在浏览器中完成 PIN 输入和签名，私钥全程不离开本地 UKEY，安全性最高
- 两者互补，覆盖所有场景

---

## 一、SDK 环境配置

### 1.1 动态库文件

| 平台 | 主库 | SKF 底层库 |
|------|------|-----------|
| Windows x64 | `UsbKeyGX-2.0.1.8_x64.dll` | `SKF_usb_ms_22.0520_with_log.dll` |
| Windows x86 | `UsbKeyGX-2.0.1.8_x86.dll` | `SKF_usb_ms_22.0520_with_log.dll` |
| Ubuntu x64 | `libUsbKeyGX-2.0.1.6-1-amd64.so` | `libskf_usb_ms_x86_64_22.0607_no_log.so` |
| CentOS x64 | `libUsbKeyGX-2.0.1.7-1-amd64.so` | `libskf_usb_ms_x86_64_22.0607_no_log.so` |

**部署要求：**
- Windows：SKF 库放入 `C:\Windows\System32`，其余依赖库与主 DLL 同目录
- Linux：SKF 库放入 `/usr/local/lib`，执行 `ldconfig` 刷新缓存

### 1.2 Python ctypes 加载方式（推荐）

```python
import ctypes, os, platform

def load_ukey_lib():
    if platform.system() == "Windows":
        lib_path = os.path.join(os.path.dirname(__file__), "UsbKeyGX-2.0.1.8_x64.dll")
        return ctypes.CDLL(lib_path)
    else:
        return ctypes.CDLL("libUsbKeyGX-2.0.1.6-1-amd64.so")

ukey = load_ukey_lib()
```

### 1.3 初始化流程

```python
# 必须在所有接口调用前执行
ret = ukey.InitDevEx()
assert ret == 0, f"InitDevEx failed: {ret}"

# 可选：指定日志路径（调试用）
# ukey.InitDevWithLogPath(b"./logs/skf.txt")
```

---

## 二、核心接口封装（Python ctypes）

### 2.1 设备管理

```python
def get_serial_number() -> str:
    buf = ctypes.create_string_buffer(32)
    ret = ukey.GetSerialNumber(buf, ctypes.c_size_t(32))
    assert ret == 0
    return buf.value.decode()

def get_dev_list() -> list[str]:
    # 两步调用：先获取长度，再获取内容
    buf_len = ctypes.c_size_t(0)
    ukey.GetDevList(None, ctypes.byref(buf_len))
    buf = ctypes.create_string_buffer(buf_len.value)
    ukey.GetDevList(buf, ctypes.byref(buf_len))
    # 设备名以 \0 分隔
    return [s for s in buf.raw.split(b'\x00') if s]
```

### 2.2 PIN 验证

```python
import time

def verify_pin(pin: str, ttl_seconds: int = 3600) -> bool:
    expire_to = ctypes.c_long(int(time.time()) + ttl_seconds)
    retry_count = ctypes.c_uint(0)
    ret = ukey.VerifyUserPIN(
        pin.encode(),
        ctypes.byref(expire_to),
        ctypes.byref(retry_count)
    )
    if ret != 0:
        raise ValueError(f"PIN验证失败，剩余重试次数: {retry_count.value}")
    return True
```

**注意：** PIN 验证通过后，后续接口调用在 `expire_to` 时间内无需重复验证。

### 2.3 SM2 签名（GMT0016 格式）

```python
def sm2_sign(data: bytes, container: str = "AnDangECCContainer",
             uid: bytes = b"1234567812345678") -> str:
    """返回 base64 编码的签名"""
    sign_buf = ctypes.create_string_buffer(512)
    sign_len = ctypes.c_size_t(512)
    ret = ukey.GetECCSignDataEx(
        container.encode(),
        data, ctypes.c_size_t(len(data)),
        sign_buf, ctypes.byref(sign_len),
        uid, ctypes.c_size_t(len(uid)),
        ctypes.c_int(0)   # 0 = GMT0016 格式
    )
    assert ret == 0, f"SM2签名失败: {ret}"
    return sign_buf.value[:sign_len.value].decode()
```

### 2.4 SM2 验签

```python
def sm2_verify_local(data: bytes, signature: str,
                     container: str = "AnDangECCContainer",
                     uid: bytes = b"1234567812345678") -> bool:
    """使用本机 UKEY 验签"""
    sig_bytes = signature.encode()
    ret = ukey.GetECCVerifyEx(
        container.encode(),
        data, ctypes.c_size_t(len(data)),
        sig_bytes, ctypes.c_size_t(len(sig_bytes)),
        uid, ctypes.c_size_t(len(uid)),
        ctypes.c_int(0)
    )
    return ret == 0

def sm2_verify_external(pub_der: bytes, data: bytes, signature: str,
                        uid: bytes = b"1234567812345678") -> bool:
    """使用外部 DER 格式公钥验签（无需 UKEY 在线）"""
    sig_bytes = signature.encode()
    ret = ukey.ExternalGetECCVerify(
        pub_der, ctypes.c_size_t(len(pub_der)),
        data, ctypes.c_size_t(len(data)),
        sig_bytes, ctypes.c_size_t(len(sig_bytes)),
        uid, ctypes.c_size_t(len(uid)),
        ctypes.c_int(0)
    )
    return ret == 0
```

### 2.5 导出 SM2 公钥

```python
def export_ecc_pubkey() -> str:
    """导出签名公钥（DER/PEM 格式，base64 编码）"""
    buf = ctypes.create_string_buffer(512)
    buf_len = ctypes.c_size_t(512)
    ret = ukey.ExportECCPublicKey(buf, ctypes.byref(buf_len))
    assert ret == 0
    return buf.value[:buf_len.value].decode()

def export_pubkey_der(alg: str = "SM2", use: str = "Encrypt",
                      container: str = "AnDangECCContainer") -> bytes:
    """导出 DER 格式公钥（用于 EncryptForSession）"""
    buf = ctypes.create_string_buffer(4096)
    buf_len = ctypes.c_size_t(4096)
    ret = ukey.ExportPublicKey(alg.encode(), use.encode(),
                               container.encode(), buf, ctypes.byref(buf_len))
    assert ret == 0
    return bytes(buf.raw[:buf_len.value])
```

### 2.6 会话加密（信封加密 Shamir 分片）

```python
def session_encrypt(plaintext: bytes, recipient_pub_der: bytes,
                    container: str = "AnDangECCContainer") -> tuple[bytes, bytes]:
    """
    使用接收方 SM2 公钥加密数据（SM4-ECB 会话加密）
    返回: (wrapped_key, enc_data)
    """
    wrapped_key = ctypes.create_string_buffer(1024)
    wrapped_key_len = ctypes.c_size_t(1024)
    enc_data = ctypes.create_string_buffer(len(plaintext) + 64)
    enc_data_len = ctypes.c_size_t(len(plaintext) + 64)

    ret = ukey.EncryptForSession(
        container.encode(),
        recipient_pub_der, ctypes.c_size_t(len(recipient_pub_der)),
        ctypes.c_int(2),   # 2 = SM4-128-ECB
        plaintext, ctypes.c_size_t(len(plaintext)),
        wrapped_key, ctypes.byref(wrapped_key_len),
        enc_data, ctypes.byref(enc_data_len)
    )
    assert ret == 0, f"会话加密失败: {ret}"
    return (bytes(wrapped_key.raw[:wrapped_key_len.value]),
            bytes(enc_data.raw[:enc_data_len.value]))

def session_decrypt(wrapped_key: bytes, enc_data: bytes,
                    container: str = "AnDangECCContainer") -> bytes:
    """使用本机 UKEY 私钥解密（需先 VerifyUserPIN）"""
    out_buf = ctypes.create_string_buffer(len(enc_data) + 64)
    out_len = ctypes.c_size_t(len(enc_data) + 64)
    ret = ukey.DecryptForSession(
        container.encode(),
        wrapped_key, ctypes.c_size_t(len(wrapped_key)),
        ctypes.c_int(2),   # SM4-128-ECB
        enc_data, ctypes.c_size_t(len(enc_data)),
        out_buf, ctypes.byref(out_len)
    )
    assert ret == 0, f"会话解密失败: {ret}"
    return bytes(out_buf.raw[:out_len.value])
```

### 2.7 SM3 哈希

```python
def sm3_hash(data: bytes) -> str:
    """返回 base64 编码的 SM3 哈希值"""
    buf = ctypes.create_string_buffer(64)
    buf_len = ctypes.c_size_t(64)
    ret = ukey.Hash(data, ctypes.c_size_t(len(data)),
                    b"1", buf, ctypes.byref(buf_len), b"SM3")
    assert ret == 0
    return buf.value[:buf_len.value].decode()
```

### 2.8 键值对存储

```python
def kv_write(key: str, value: str):
    """写入 UKEY 内部键值对（需先 VerifyUserPIN）"""
    ret = ukey.WriteKeyValue(
        key.encode(), ctypes.c_size_t(len(key)),
        value.encode(), ctypes.c_size_t(len(value))
    )
    assert ret == 0, f"KV写入失败: {ret}"

def kv_read(key: str) -> str:
    buf = ctypes.create_string_buffer(1024)
    buf_len = ctypes.c_size_t(1024)
    ret = ukey.GetKeyValue(
        key.encode(), ctypes.c_size_t(len(key)),
        buf, ctypes.byref(buf_len)
    )
    assert ret == 0, f"KV读取失败: {ret}"
    return buf.value[:buf_len.value].decode()
```

### 2.9 随机数生成

```python
def gen_random(length: int = 32) -> bytes:
    buf = ctypes.create_string_buffer(length)
    ret = ukey.GenRandom(buf, ctypes.c_int(length))
    assert ret == 0
    return bytes(buf.raw)
```

---

## 二点五、前端中间件路径（JavaScript SDK）

前端页面通过 `usbkey.js` 调用本地中间件，实现审批人/受益人在浏览器中操作 UKEY。

**前提：** 用户机器已安装 `AnDang-UKeyGX-2.0.1.8-x64.msi`，中间件监听 `http://127.0.0.1:2300/api/`

### 审批人签名流程（前端）

```javascript
// 1. 验证 PIN
const pinResult = VerifyPIN(userInputPin);
if (pinResult.code !== 0) { alert("PIN 错误"); return; }

// 2. 构造待签名内容
const payload = JSON.stringify({
    request_id: reqId,
    decision: "approve",
    timestamp: Date.now(),
});

// 3. SM2 签名
const signResult = GetECCSignData(payload);
if (signResult.code !== 0) { alert("签名失败"); return; }

// 4. 获取设备序列号
const snResult = GetSerialNumber();

// 5. 导出公钥（首次注册时）
const pubResult = ExportPubKey("SM2", "Sign");

// 6. 提交到后端
await fetch("/api/v1/approval/requests/" + reqId + "/decide", {
    method: "POST",
    body: JSON.stringify({
        decision: "approve",
        signature: signResult.data.HashData,
        ukey_serial: snResult.data.sn,
        pubkey: pubResult.data.PublicKey,
    })
});
```

### 受益人解密分片流程（前端）

```javascript
// 1. 验证 PIN
VerifyPIN(userInputPin);

// 2. 解密分片（使用本机 UKEY 私钥）
const decResult = DecryptForSession(
    "sm4-128-ecb",
    encShareInfo.enc_session_key,   // 后端返回的加密会话密钥
    encShareInfo.enc_share,          // 后端返回的加密分片
    "AnDangECCContainer"
);

// 3. SM2 签名解锁记录
const unlockRecord = JSON.stringify({
    asset_id: assetId,
    beneficiary_id: myId,
    unlocked_at: Date.now(),
});
const sig = GetECCSignData(unlockRecord);

// 4. 提交解密后的分片和签名
await fetch("/api/v1/legacy/assets/" + assetId + "/unlock", {
    method: "POST",
    body: JSON.stringify({
        beneficiary_id: myId,
        decrypted_share: decResult.data.pbData,
        signature: sig.data.HashData,
    })
});
```

---

## 三、模块实现方案

### 3.1 HardKey 模块（硬件令牌层）

**文件：** `ukey/device.py`

封装上述所有 SDK 调用，提供统一的 `UKeyDevice` 类：

```python
class UKeyDevice:
    def __init__(self, pin: str, container: str = "AnDangECCContainer"):
        self._lib = load_ukey_lib()
        self._lib.InitDevEx()
        self._container = container
        verify_pin(pin)  # 初始化时验证 PIN

    def sign(self, data: bytes) -> str:
        return sm2_sign(data, self._container)

    def verify(self, data: bytes, sig: str, pub_der: bytes = None) -> bool:
        if pub_der:
            return sm2_verify_external(pub_der, data, sig)
        return sm2_verify_local(data, sig, self._container)

    def encrypt_for(self, plaintext: bytes, recipient_pub_der: bytes) -> tuple:
        return session_encrypt(plaintext, recipient_pub_der, self._container)

    def decrypt(self, wrapped_key: bytes, enc_data: bytes) -> bytes:
        return session_decrypt(wrapped_key, enc_data, self._container)

    def export_pubkey(self) -> bytes:
        return export_pubkey_der("SM2", "Encrypt", self._container)

    def serial(self) -> str:
        return get_serial_number()
```

**容器约定：**
- 签名容器：`AnDangECCContainer`（SM2 签名密钥对）
- 加密容器：`AnDangECCContainer`（SM2 加密密钥对，`useType="Encrypt"`）

---

### 3.2 ApprovalCore 模块（多方审批）

**核心流程与 SDK 调用映射：**

```
AI Agent 发起请求
    │
    ▼
创建 ApprovalRequest（写入数据库）
    │
    ▼
通知审批人（钉钉/邮件 Webhook）
    │
    ▼
审批人操作：
    1. VerifyUserPIN(pin)          ← 身份认证
    2. 构造待签名内容：
       sign_payload = json({
           "request_id": req_id,
           "decision": "approve",
           "timestamp": now,
           "approver_serial": GetSerialNumber()
       })
    3. GetECCSignDataEx(container, sign_payload, ..., uid, 0)  ← SM2 签名
    4. 提交 {decision, signature, ukey_serial, pubkey}
    │
    ▼
服务端验签：
    ExternalGetECCVerify(pub_der, sign_payload, signature, uid, 0)
    │
    ▼
达到 M-of-N 阈值 → 签发临时令牌
```

**临时令牌签发（服务端 UKEY 签名）：**

```python
def issue_token(request_id: str, resource: str, ttl: int = 300) -> dict:
    payload = {
        "request_id": request_id,
        "resource": resource,
        "issued_at": int(time.time()),
        "expires_at": int(time.time()) + ttl,
        "nonce": gen_random(16).hex()
    }
    payload_bytes = json.dumps(payload, sort_keys=True).encode()
    signature = sm2_sign(payload_bytes)  # 服务端 UKEY 签名
    return {"payload": payload, "signature": signature,
            "server_serial": get_serial_number()}
```

---

### 3.3 SecretSplit 模块（Shamir 分片）

**Shamir 实现：** 使用 `secretsharing` 库（纯 Python，GF(2^8) 域）

**分片加密存储流程：**

```python
from secretsharing import SecretSharer

def split_and_encrypt(secret: bytes, beneficiaries: list[dict],
                      threshold: int) -> list[dict]:
    """
    secret: 资产密钥（bytes）
    beneficiaries: [{"id": str, "pub_der": bytes}, ...]
    threshold: 最少需要几份恢复
    返回: [{"beneficiary_id", "wrapped_key", "enc_share"}, ...]
    """
    # 1. Shamir 分片
    secret_hex = secret.hex()
    shares = SecretSharer.split_secret(secret_hex, threshold, len(beneficiaries))

    # 2. 每份分片用对应受益人的 SM2 公钥加密
    encrypted_shares = []
    for i, b in enumerate(beneficiaries):
        share_bytes = shares[i].encode()
        wrapped_key, enc_share = session_encrypt(share_bytes, b["pub_der"])
        encrypted_shares.append({
            "beneficiary_id": b["id"],
            "wrapped_key": wrapped_key.hex(),
            "enc_share": enc_share.hex()
        })
    return encrypted_shares

def reconstruct_secret(decrypted_shares: list[str]) -> bytes:
    """decrypted_shares: 解密后的分片字符串列表"""
    secret_hex = SecretSharer.recover_secret(decrypted_shares)
    return bytes.fromhex(secret_hex)
```

---

### 3.4 DigitalLegacy 模块（数字遗产）

#### 3.4.1 资产登记

```python
def register_asset(owner_ukey: UKeyDevice, asset_name: str,
                   asset_key: bytes, beneficiaries: list[dict],
                   threshold: int, timelock_days: int = 180) -> str:
    """
    1. 分片加密
    2. 记录时间锁参数
    3. 所有者 UKEY 签名登记记录（不可抵赖）
    """
    asset_id = gen_random(16).hex()
    encrypted_shares = split_and_encrypt(asset_key, beneficiaries, threshold)

    # 登记记录签名
    record = json.dumps({
        "asset_id": asset_id,
        "asset_name": asset_name,
        "owner_serial": owner_ukey.serial(),
        "threshold": threshold,
        "timelock_days": timelock_days,
        "registered_at": int(time.time()),
        "share_count": len(beneficiaries)
    }, sort_keys=True).encode()
    signature = owner_ukey.sign(record)

    # 存入数据库（encrypted_shares + timelock + signature）
    db.save_asset(asset_id, encrypted_shares, timelock_days, signature)
    return asset_id
```

#### 3.4.2 存活打卡

```python
def checkin(owner_ukey: UKeyDevice, asset_id: str):
    """所有者定期打卡，重置时间锁"""
    payload = json.dumps({
        "asset_id": asset_id,
        "checkin_at": int(time.time()),
        "owner_serial": owner_ukey.serial()
    }, sort_keys=True).encode()
    signature = owner_ukey.sign(payload)
    db.update_checkin(asset_id, int(time.time()), signature)
```

#### 3.4.3 多方解锁

```python
def unlock_asset(asset_id: str, unlock_requests: list[dict]) -> bytes:
    """
    unlock_requests: [
        {"beneficiary_id": str, "ukey": UKeyDevice, "pin": str}, ...
    ]
    """
    asset = db.get_asset(asset_id)

    # 1. 验证时间锁
    last_checkin = asset["last_checkin"]
    timelock_days = asset["timelock_days"]
    if time.time() - last_checkin < timelock_days * 86400:
        raise ValueError("时间锁未到期")

    # 2. 每位受益人解密自己的分片
    decrypted_shares = []
    for req in unlock_requests:
        b_id = req["beneficiary_id"]
        enc_share_info = asset["shares"][b_id]

        # 受益人 UKEY 解密分片
        verify_pin(req["pin"])
        share_bytes = req["ukey"].decrypt(
            bytes.fromhex(enc_share_info["wrapped_key"]),
            bytes.fromhex(enc_share_info["enc_share"])
        )

        # 受益人签名解锁记录（不可抵赖）
        unlock_record = json.dumps({
            "asset_id": asset_id,
            "beneficiary_id": b_id,
            "unlocked_at": int(time.time()),
            "serial": req["ukey"].serial()
        }, sort_keys=True).encode()
        sig = req["ukey"].sign(unlock_record)
        db.save_unlock_record(asset_id, b_id, sig)

        decrypted_shares.append(share_bytes.decode())

    # 3. Shamir 重建密钥（内存中，不落盘）
    asset_key = reconstruct_secret(decrypted_shares)
    return asset_key  # 调用方负责使用后清零
```

---

### 3.5 审计链（SM3 哈希链）

```python
def append_audit_log(prev_hash: str, event: dict) -> str:
    """构建不可篡改的审计链"""
    entry = json.dumps({
        "prev_hash": prev_hash,
        "event": event,
        "timestamp": int(time.time())
    }, sort_keys=True).encode()
    current_hash = sm3_hash(entry)
    db.save_audit_entry(entry, current_hash)
    return current_hash
```

---

## 四、开发阶段计划

### Phase 1：UKEY 接口层（第 1-2 周）

| 任务 | SDK 接口 | 输出 |
|------|---------|------|
| 动态库加载与初始化 | `InitDevEx`, `GetDevList` | `ukey/device.py` |
| PIN 验证封装 | `VerifyUserPIN` | `ukey/auth.py` |
| SM2 签名/验签 | `GetECCSignDataEx`, `GetECCVerifyEx`, `ExternalGetECCVerify` | `ukey/signer.py` |
| 公钥导出 | `ExportECCPublicKey`, `ExportPublicKey` | `ukey/signer.py` |
| 会话加解密 | `EncryptForSession`, `DecryptForSession` | `ukey/crypto.py` |
| SM3 哈希 | `Hash` | `ukey/crypto.py` |
| 随机数 | `GenRandom` | `ukey/crypto.py` |
| 键值对存储 | `WriteKeyValue`, `GetKeyValue` | `ukey/storage.py` |
| 设备序列号 | `GetSerialNumber` | `ukey/device.py` |

**验收标准：** 单元测试覆盖所有接口，含错误码处理和 PIN 锁定场景。

### Phase 2：密码学核心（第 2-3 周）

| 任务 | 依赖 | 输出 |
|------|------|------|
| Shamir 秘密共享 | `secretsharing` 库 | `crypto/shamir.py` |
| 信封加密（分片加密存储） | Phase 1 会话加密 | `crypto/envelope.py` |
| 临时令牌签发与验证 | Phase 1 SM2 签名 | `token/issuer.py` |
| SM3 审计哈希链 | Phase 1 SM3 | `audit/chain.py` |

### Phase 3：ApprovalCore 审批模块（第 3-5 周）

| 任务 | 依赖 | 输出 |
|------|------|------|
| M-of-N 状态机 | Phase 2 令牌 | `approval/engine.py` |
| 审批策略引擎 | 数据库 | `approval/policy.py` |
| 通知服务（钉钉/邮件） | — | `approval/notifier.py` |
| REST API | FastAPI | `api/approval.py` |
| MCP Server 工具 | MCP SDK | `api/mcp_server.py` |

**MCP 工具列表：**
- `hufudun_request_access` — AI Agent 发起授权请求
- `hufudun_check_status` — 查询审批状态
- `hufudun_execute` — 执行已授权操作

### Phase 4：DigitalLegacy 数字遗产模块（第 5-7 周）

| 任务 | 依赖 | 输出 |
|------|------|------|
| 资产登记与分片存储 | Phase 2 Shamir | `legacy/asset.py` |
| 时间锁机制与调度器 | APScheduler | `legacy/timelock.py` |
| 存活打卡流程 | Phase 1 签名 | `legacy/checkin.py` |
| 多方解锁流程 | Phase 2 信封解密 | `legacy/unlock.py` |
| 紧急触发机制 | 数据库 | `legacy/trigger.py` |

### Phase 5：集成与演示（第 7-8 周）

- Web 管理控制台（复用厂商前端 JDK）
- 端到端测试（AI Agent → 审批 → 令牌 → 执行）
- 数字遗产完整流程演示
- Demo 录制

---

## 五、错误码处理

参考 `ErrorCode.txt`，关键错误码：

| 错误码 | 含义 | 处理方式 |
|--------|------|---------|
| `0` | 成功 | — |
| PIN 错误码 | PIN 验证失败 | 返回剩余重试次数，≤0 时提示锁定 |
| 设备未找到 | UKEY 未插入 | 提示用户插入设备 |
| 容器不存在 | 容器名错误 | 调用 `EnumContainerList` 列出可用容器 |

```python
UKEY_OK = 0

def check_ret(ret: int, op: str):
    if ret != 0:
        raise UKeyError(f"{op} 失败，错误码: {hex(ret)}")
```

---

## 六、安全注意事项

1. **私钥不离开 UKEY**：所有签名和解密操作在硬件内完成，Python 层只传递数据，不接触私钥。
2. **内存清零**：`reconstruct_secret` 返回的资产密钥使用后立即清零（`ctypes.memset` 或 `bytearray` 覆写）。
3. **PIN 有效期**：`VerifyUserPIN` 的 `expire_to` 设置为操作所需最短时间，避免长期有效。
4. **分片不落盘明文**：Shamir 分片在内存中生成后立即用接收方公钥加密，明文分片不写入任何持久化存储。
5. **审计签名**：所有关键操作（登记、打卡、解锁）均附带 UKEY SM2 签名，存入审计链。
