const baseUrl = "http://127.0.0.1:2300/api/"


function httpReq(url, data) {
	var _xmlhttp;
	var _url = baseUrl + url;
	var json = data;

	if (_xmlhttp == null) {
		if (window.XMLHttpRequest) {
			// code for IE7+, Firefox, Chrome, Opera, Safari
			_xmlhttp = new XMLHttpRequest();
		} else {
			// code for IE6, IE5
			_xmlhttp = new ActiveXObject("Microsoft.XMLHTTP");
		}
	}

	try {
		_xmlhttp.open("POST", _url, false);
		_xmlhttp.setRequestHeader("Content-type", "application/json");
		if (json != "") {
			_xmlhttp.send(data);
		} else {
			_xmlhttp.send();
		}

	} catch (err) {
		return {
			"msg": "接口调用失败,请检查中间件是否安装或启动。",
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
			"msg": "接口调用失败,中间件内部错误。",
			"data": null,
		};

		console.log(res)
		return res;
	}
}

//获取设备编号
function GetSerialNumber() {
	var res = httpReq("GetSerialNumber", "")
	return res
}

//私钥签名
//pbData string 待签名的内容
function GetRSASignData(pbData) {
	let req = {
		"pbData": pbData
	}
	var res = httpReq("GetRSASignData", JSON.stringify(req))
	return res
}

//导出公钥
function ExportRSAPublicKey() {
	var res = httpReq("ExportRSAPublicKey", "")
	return res
}

//读取用户名
function GetUserName() {
	var res = httpReq("GetUserName", "")
	return res
}

//写入用户名
function WriteUserName(name) {
	let req = {
		"UserName": name
	}
	var res = httpReq("WriteUserName", JSON.stringify(req))
	return res
}

//生成随机数
function GenRandom(length) {
	let req = {
		"length": length
	}
	var res = httpReq("GenRandom", JSON.stringify(req))
	return res
}

//公钥验签
function GetRSAVerify(pbData, pbSignature) {
	let req = {
		"pbData": pbData,
		"pbSignature": pbSignature
	}
	var res = httpReq("GetRSAVerify", JSON.stringify(req))
	return res
}

//获取当前版本号
function GetVersion() {
	var res = httpReq("GetVersion", "")
	return res
}

//导出ECC公钥
function ExportECCPublicKey() {
	var res = httpReq("ExportECCPublicKey", "")
	return res
}

//ECC私钥签名
function GetECCSignData(pbData) {
	let req = {
		"pbData": pbData,
	}
	var res = httpReq("GetECCSignData", JSON.stringify(req))
	return res
}

//ECC公钥验签
function GetECCVerify(pbData, pbSignature) {
	let req = {
		"pbData": pbData,
		"pbSignature": pbSignature
	}
	var res = httpReq("GetECCVerify", JSON.stringify(req))
	return res
}

//外部ECC公钥加密
function ExternalECCEncrypt(ECCPublicKey, data, flag) {
	let req = {
		"ECCPublicKey": ECCPublicKey,
		"data": data,
		"flag": flag,
	}
	var res = httpReq("ExternalECCEncrypt", JSON.stringify(req))
	return res
}

//外部ECC私钥解密
function ExternalECCDecrypt(ECCPrivateKey, data, flag) {
	let req = {
		"ECCPrivateKey": ECCPrivateKey,
		"data": data,
		"flag": flag,
	}
	var res = httpReq("ExternalECCDecrypt", JSON.stringify(req))
	return res
}

//外部ECC私钥签名
function ExternalECCSign(ECCPublicKey, ECCPrivateKey, data) {
	let req = {
		"ECCPublicKey": ECCPublicKey,
		"ECCPrivateKey": ECCPrivateKey,
		"data": data
	}
	var res = httpReq("ExternalECCSign", JSON.stringify(req))
	return res
}

//外部ECC公钥验签
function ExternalECCVerify(ECCPublicKey, data, pbSignature) {
	let req = {
		"ECCPublicKey": ECCPublicKey,
		"pbSignature": pbSignature,
		"data": data
	}
	var res = httpReq("ExternalECCVerify", JSON.stringify(req))
	return res
}

//SM3哈希摘要运算
function Hash(algType, data, flag) {
	let req = {
		"AlgType": algType,
		"data": data,
		"flag": flag
	}
	var res = httpReq("Hash", JSON.stringify(req))
	return res
}

//Mac校验
function MacVerify(data, flag) {
	let req = {
		"flag": flag,
		"data": data,
	}
	var res = httpReq("MacVerify", JSON.stringify(req))
	return res
}

//外部RSA公钥加密
function ExternalRSAEncrypt(RSAPublicKey, data) {
	let req = {
		"data": data,
		"RSAPublicKey": RSAPublicKey,
	}
	var res = httpReq("ExternalRSAEncrypt", JSON.stringify(req))
	return res
}

//外部RSA私钥解密
function ExternalRSADecrypt(RSAprivatekey, data) {
	let req = {
		"data": data,
		"RSAprivatekey": RSAprivatekey,
	}
	var res = httpReq("ExternalRSADecrypt", JSON.stringify(req))
	return res
}

//写入Key和Value键值对
function WriteKeyValue(key, value) {
	let req = {
		"Key": key,
		"Value": value,
	}
	var res = httpReq("WriteKeyValue", JSON.stringify(req))
	return res
}

//读取Key对应的Value
function GetKeyValue(key) {
	let req = {
		"Key": key,
	}
	var res = httpReq("GetKeyValue", JSON.stringify(req))
	return res
}

//删除Key
function DeleteKey(key) {
	let req = {
		"Key": key,
	}
	var res = httpReq("DeleteKey", JSON.stringify(req))
	return res
}

//ListKey
function ListKey() {
	var res = httpReq("ListKey", "")
	return res
}

//导入证书
function ImportCert(algType, useType, cert, WrappdKey, EncryptKeyPair, CertForEncrypt) {
	var req = {
		"CertType": "cer",
		"AlgType": algType,
		"UseType": useType,
		"ContainerName": containerName,
		"Cert": cert,
		"WrappdKey": WrappdKey,
		"EncryptKeyPair": EncryptKeyPair,
		"CertForEncrypt": CertForEncrypt
	}
	var res = httpReq("ImportCert", JSON.stringify(req))
	return res;
}

//导出证书
function ExportCert(algType, useType,containerName) {
	var req = {
		"AlgType": algType,
		"UseType": useType,
		"ContainerName":containerName
	}
	var res = httpReq("ExportCert", JSON.stringify(req))
	return res;
}

//导出公钥
function ExportPubKey(algType, useType) {
	var req = {
		"AlgType": algType,
		"UseType": useType
	}
	var res = httpReq("ExportPublicKey", JSON.stringify(req))
	return res;
}

// 验证PIN
function VerifyPIN(PIN) {
	var req = {
		"UserPIN": PIN
	}
	var res = httpReq("VerifyUserPIN", JSON.stringify(req))
	return res;
}

// 修改PIN
function ChangePIN(PIN, NewPIN) {
	var req = {
		"UserPIN": PIN,
		"UserNewPIN": NewPIN
	}
	var res = httpReq("ChangeUserPIN", JSON.stringify(req))
	return res;
}

// 生成挑战码
function GenerateUserCode(PIN, NewPIN) {
	var res = httpReq("GenerateUserCode", "")
	return res;
}

// 解锁PIN
function UnblockPIN(code, data) {
	var req = {
		"ChallengeCode": code,
		"AnswerData": data
	}
	var res = httpReq("RemoteUnblockPIN", JSON.stringify(req))
	return res;
}

function GenerateUserData(code) {
	var req = {
		"AdminPIN": "12345678",
		"ChallengeCode": code
	}
	return httpReq("GenerateUserData", JSON.stringify(req))
}

function EnumContainerList() {
	var req = {}
	return httpReq("EnumContainerList", JSON.stringify(req))
}

function EnumCertList() {
	var req = {}
	return httpReq("EnumCertList", JSON.stringify(req))
}

function EncryptForSession(algType, key, pbData, containerName) {
	var req = {
		"pemPk8PubKey": key,
		"algType": algType,
		"pbData": pbData,
		"ContainerName": containerName
	}
	return httpReq("EncryptForSession", JSON.stringify(req))
}

function DecryptForSession(algType, EncKey, pbEncData, containerName) {
	var req = {
		"EncryptSessionKey": EncKey,
		"algType": algType,
		"pbEncData": pbEncData,
		"ContainerName": containerName
	}
	return httpReq("DecryptForSession", JSON.stringify(req))
}