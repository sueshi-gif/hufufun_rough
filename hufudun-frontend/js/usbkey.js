const baseUrl = "http://localhost:3001/api/ukey/"


function httpReq(method, url, data) {
	var _xmlhttp;
	var _url = baseUrl + url;

	if (_xmlhttp == null) {
		if (window.XMLHttpRequest) {
			_xmlhttp = new XMLHttpRequest();
		} else {
			_xmlhttp = new ActiveXObject("Microsoft.XMLHTTP");
		}
	}

	try {
		_xmlhttp.open(method, _url, false);
		_xmlhttp.setRequestHeader("Content-type", "application/json");
		if (data != null && data != "") {
			_xmlhttp.send(JSON.stringify(data));
		} else {
			_xmlhttp.send();
		}

	} catch (err) {
		return {
			"msg": "接口调用失败,请检查后端服务是否启动。",
		}
	}

	if (_xmlhttp.readyState == 4 && _xmlhttp.status == 200) {
		let res = JSON.parse(_xmlhttp.responseText)

		if (res.msg == "Ukey not insert") {
			res.msg = "检测不到UKey，请插入UKey后重试"
		}

		return res;
	} else {
		let res = {
			"code": 9999,
			"msg": "接口调用失败,后端服务内部错误。",
			"data": null,
		};

		console.log(res)
		return res;
	}
}

//获取设备编号
function GetSerialNumber() {
	var res = httpReq("GET", "serial", null)
	if (res.code === 0 && res.data) {
		res.data = { sn: res.data.sn }
	}
	return res
}

//私钥签名
function GetRSASignData(pbData) {
	var res = httpReq("POST", "sign", { data: pbData })
	if (res.code === 0 && res.data) {
		res.data = { HashData: res.data.signature }
	}
	return res
}

//导出公钥
function ExportRSAPublicKey() {
	var res = httpReq("GET", "pubkey", null)
	if (res.code === 0 && res.data) {
		res.data = { PublicKey: res.data.pubkey }
	}
	return res
}

//读取用户名
function GetUserName() {
	return httpReq("GET", "username", null)
}

//写入用户名
function WriteUserName(name) {
	return httpReq("POST", "username", { UserName: name })
}

//生成随机数
function GenRandom(length) {
	var res = httpReq("GET", "random?length=" + (length || 32), null)
	if (res.code === 0 && res.data) {
		res.data = { data: res.data.random }
	}
	return res
}

//公钥验签
function GetRSAVerify(pbData, pbSignature) {
	return httpReq("POST", "verify", { data: pbData, signature: pbSignature })
}

//获取当前版本号
function GetVersion() {
	return httpReq("GET", "version", null)
}

//导出ECC公钥
function ExportECCPublicKey() {
	var res = httpReq("GET", "pubkey", null)
	if (res.code === 0 && res.data) {
		res.data = { ECCPublicKey: res.data.pubkey }
	}
	return res
}

//ECC私钥签名
function GetECCSignData(pbData) {
	var res = httpReq("POST", "sign", { data: pbData })
	if (res.code === 0 && res.data) {
		res.data = { HashData: res.data.signature }
	}
	return res
}

//ECC公钥验签
function GetECCVerify(pbData, pbSignature) {
	return httpReq("POST", "verify", { data: pbData, signature: pbSignature })
}

//外部ECC公钥加密
function ExternalECCEncrypt(ECCPublicKey, data, flag) {
	return httpReq("POST", "external-encrypt", { ECCPublicKey, data, flag })
}

//外部ECC私钥解密
function ExternalECCDecrypt(ECCPrivateKey, data, flag) {
	return httpReq("POST", "external-decrypt", { ECCPrivateKey, data, flag })
}

//外部ECC私钥签名
function ExternalECCSign(ECCPublicKey, ECCPrivateKey, data) {
	return httpReq("POST", "external-sign", { ECCPublicKey, ECCPrivateKey, data })
}

//外部ECC公钥验签
function ExternalECCVerify(ECCPublicKey, data, pbSignature) {
	return httpReq("POST", "external-verify", { ECCPublicKey, data, pbSignature })
}

//SM3哈希摘要运算
function Hash(algType, data, flag) {
	var res = httpReq("POST", "hash", { data })
	if (res.code === 0 && res.data) {
		res.data = { data: res.data.hash }
	}
	return res
}

//Mac校验
function MacVerify(data, flag) {
	return httpReq("POST", "mac-verify", { data, flag })
}

//外部RSA公钥加密
function ExternalRSAEncrypt(RSAPublicKey, data) {
	return httpReq("POST", "external-rsa-encrypt", { RSAPublicKey, data })
}

//外部RSA私钥解密
function ExternalRSADecrypt(RSAprivatekey, data) {
	return httpReq("POST", "external-rsa-decrypt", { RSAprivatekey, data })
}

//写入Key和Value键值对
function WriteKeyValue(key, value) {
	return httpReq("POST", "kv-write", { key, value })
}

//读取Key对应的Value
function GetKeyValue(key) {
	var res = httpReq("POST", "kv-read", { key })
	if (res.code === 0 && res.data) {
		res.data = { Value: res.data.value }
	}
	return res
}

//删除Key
function DeleteKey(key) {
	return httpReq("POST", "kv-delete", { key })
}

//ListKey
function ListKey() {
	return httpReq("GET", "kv-list", null)
}

//导入证书
function ImportCert(algType, useType, cert, WrappdKey, EncryptKeyPair, CertForEncrypt) {
	return httpReq("POST", "import-cert", {
		CertType: "cer", AlgType: algType, UseType: useType,
		ContainerName: containerName, Cert: cert,
		WrappdKey, EncryptKeyPair, CertForEncrypt
	})
}

//导出证书
function ExportCert(algType, useType, containerName) {
	return httpReq("POST", "export-cert", { AlgType: algType, UseType: useType, ContainerName: containerName })
}

//导出公钥
function ExportPubKey(algType, useType) {
	var res = httpReq("GET", "pubkey", null)
	if (res.code === 0 && res.data) {
		res.data = { PublicKey: res.data.pubkey }
	}
	return res
}

// 验证PIN
function VerifyPIN(PIN) {
	return httpReq("POST", "verify-pin", { pin: PIN })
}

// 修改PIN
function ChangePIN(PIN, NewPIN) {
	return httpReq("POST", "change-pin", { pin: PIN, newPin: NewPIN })
}

// 生成挑战码
function GenerateUserCode(PIN, NewPIN) {
	return httpReq("GET", "challenge-code", null)
}

// 解锁PIN
function UnblockPIN(code, data) {
	return httpReq("POST", "unblock-pin", { ChallengeCode: code, AnswerData: data })
}

function GenerateUserData(code) {
	return httpReq("POST", "generate-user-data", { AdminPIN: "12345678", ChallengeCode: code })
}

function EnumContainerList() {
	var res = httpReq("GET", "containers", null)
	if (res.code === 0 && res.data) {
		res.data = { container: res.data.containers || res.data }
	}
	return res
}

function EnumCertList() {
	return httpReq("GET", "certs", null)
}

function EncryptForSession(algType, key, pbData, containerName) {
	var res = httpReq("POST", "encrypt", { pubKey: key, plaintext: pbData })
	if (res.code === 0 && res.data) {
		res.data = { EncSessionKey: res.data.encSessionKey, EncPbData: res.data.encData }
	}
	return res
}

function DecryptForSession(algType, EncKey, pbEncData, containerName) {
	var res = httpReq("POST", "decrypt", { encSessionKey: EncKey, encData: pbEncData })
	if (res.code === 0 && res.data) {
		res.data = { pbData: res.data.plaintext }
	}
	return res
}
