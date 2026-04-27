/**
 * @file CLibrary.h
 * @author FeiXiong (feixiong@andang.cn)
 * @brief C sdk
 * @version 2.0.1
 * @date 2024-11-04
 *
 * @copyright 上海安当技术有限公司 Copyright (c) 2024
 *
 */
#ifndef UKEY_LIBRARY_H
#define UKEY_LIBRARY_H

#include <time.h>

#ifdef __cplusplus
extern "C"
{
#endif

#if defined(WIN32) || defined(_WIN32) || defined(WIN64) || defined(_WIN64)
#if defined(DEF_USBKEY_DLL)
#ifdef __DLL_EXPORTS__
#define DLLEXPORTAPI __declspec(dllexport)
#else
#define DLLEXPORTAPI __declspec(dllimport)
#endif
#else
#define DLLEXPORTAPI
#endif
#else // linux
#define DLLEXPORTAPI
#endif

///<- 宏定义 ->///
#define MAX_KV_KEY_LEN 128    ///< key-value 最大key长度
#define MAX_KV_VALUE_LEN 1024 ///< key-value 最大value长度

    ///< ----设备管理接口---- >///
    /**
     * @brief 初始化设备
     *
     * @note 初始化设备指使用动态库提供的接口之前，先调用该方法，完成对设备上下文的初始化
     */
    void DLLEXPORTAPI InitDev();

    /**
     * @brief 初始化设备
     *
     * @note 初始化设备指使用动态库提供的接口之前，先调用该方法，完成对设备上下文的初始化
     *
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI InitDevEx();

    /**
     * @brief 初始化时指定日志路径
     *
     * @note  这是skf日志文件的全路径，其他日志也将放到这个路径所在的目录下，
     *        如D:/mylog/skf.txt,其他日志将是D:/mylog/ukey_xxx.log
     * @param logpath 日志路径
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     * */
    int DLLEXPORTAPI InitDevWithLogPath(const char *logpath);

    /**
     * @brief 获取设备列表
     *
     * @param devList 输出缓冲区 要求至少两个字节大小,当devList参数为NULL时，bufLen返回需要的缓冲区大小
     * @param bufLen  输入时是缓冲区长度，输出时是需要的实际缓冲区长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetDevList(char *devList, size_t *bufLen);

    /**
     * @brief 指定当前上下文的设备
     *
     * @note 1. 设备名由设备列表提供
     *  2. 指定了设备后，其他接口的调用都会使用该设备
     *  3. 如果没有显式指定设备，环境上下文将使用枚举到的第一个设备
     *
     * @param device_name
     * @return int
     */
    int DLLEXPORTAPI SelectDevice(const char *device_name);

    /**
     * @brief 获取设备序列号
     *
     * @param outBuf 输出缓冲区 要求是32个字节的大小
     * @param bufLen 缓冲区长度 要求是32
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetSerialNumber(char *outBuf, const size_t bufLen);

    /**
     * @brief 获取设备序列号
     *
     * @param outBuf 输出缓冲区 默认需要32个字节的大小，当outBuf是NULL时，bugLen返回需要的缓冲区的大小
     * @param bufLen 缓冲区长度，传入时是缓冲区大小，传出时是实际的序列号大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetSerialNumberEx(char *outBuf, size_t *bufLen);

    /**
     * @brief 获取ukey版本信息
     *
     * @param ver 缓冲区（32个字节）
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetUKeyVersion(char ver[32]);

    /**
     * @brief 获取ukey版本信息
     *
     * @param ver 缓冲区（32个字节）
     * @param p_verLen 缓冲区大小（输入时是指缓冲区大小，输出时被设置为实际长度）
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetUKeyVersionEx(char ver[32], size_t *p_verLen);

    ///< ----用户名管理接口---- >///
    /**
     * @brief 写入用户名
     *
     * @param username 用户名
     * @param len 用户名长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI WriteUserName(const char *username, const size_t len);

    /**
     * @brief 读出用户名
     *
     * @param username 用户名缓冲区，至少128大小，当username是NULL时，len将返回需要的缓冲区的大小
     * @param len 实际返回的用户名长度，传入时是缓冲区大小，传出时是实际的用户名大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ReadUserName(char *username, size_t *len);

    ///< ----密码服务接口---- >///
    /**
     * @brief 生成随机数
     *
     * @param random_data 随机数缓冲区，不要超过512大小
     * @param len 随机数的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GenRandom(unsigned char *random_data, const int len);

    /**
     * @brief 导出RSA签名公钥
     *
     * @param pubKey 输出缓冲区 要求是最少512个字节的大小，当pubKey是NULL时，keyLen将放回需要的缓冲区的大小
     * @param keyLen 实际公钥长度，传入时是公钥缓冲区大小，传出时是实际的公钥大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ExportRSAPublicKey(char *pubKey, size_t *keyLen);

    /**
     * @brief 获取RSA签名
     *
     * @param conName 容器名(可选)
     * @param pbData 要签名的数据 要求是最多245个字节的大小
     * @param dataLen 签名数据的长度 要求是最大245
     * @param signData 输出缓冲区 要求是至少512个字节的大小
     * （base64编码的数据），当signData是NULL时，signLen将返回需要的缓冲区的大小
     * @param signLen 签名长度，传入时是签名缓冲区大小，传出时是实际的签名大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetRSASignData(const char *conName, const char *pbData, const size_t dataLen, char *signData,
                                    size_t *signLen);

    /**
     * @brief 获取RSA签名(兼容性接口)
     *
     * @param conName 容器名
     * @param pbData 要签名的数据
     * @param dataLen 签名数据的长度
     * @param signData 输出的签名
     * @param signLen 输出的签名长度
     * @param compatiable_type 兼容类型：1：兼容旧版ukey的rsa签名流程，2：使用rfc3447的rsa签名流程
     * @return * int
     */
    int DLLEXPORTAPI GetRSASignatureEx(const char *conName, const char *pbData, const size_t dataLen, char *signData,
                                       size_t *signLen, int compatiable_type);
    /**
     * @brief RSA验签
     *
     * @param conName 容器名(可选)
     * @param pbData 原始数据
     * @param dataLen 原始数据长度
     * @param pbSignature 签名后的数据
     * @param signLen 签名数据的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetRSAVerify(const char *conName, const char *pbData, const size_t dataLen,
                                  const char *pbSignature, const size_t signLen);

    /**
     * @brief RSA验签(兼容性接口)
     *
     * @param conName 容器名（可选）
     * @param pbData 原始数据
     * @param dataLen 原始数据长度
     * @param pbSignature 签名
     * @param signLen 签名长度
     * @param compatiable_type  兼容类型：1：兼容旧版ukey的rsa验签流程，2：使用rfc3447的rsa验签流程
     * @return * int
     */
    int DLLEXPORTAPI GetRSAVerifyEx(const char *conName, const char *pbData, const size_t dataLen,
                                    const char *pbSignature, const size_t signLen, int compatiable_type);

    /**
     * @brief  使用外部公钥验签
     *
     * @param  [IN] pub_der  der格式的rsa公钥
     * @param  [IN] pub_der_len der格式的rsa公钥的长度
     * @param  [IN] pbData    原始数据
     * @param  [IN] dataLen   原始数据长度
     * @param  [IN] pbSignature 签名后的数据
     * @param  [IN] signLen   签名数据的长度
     * @param compatiable 兼容性标志 0,1
     * @return * int
     */
    int DLLEXPORTAPI ExternalGetRSAVerify(const unsigned char *pub_der, const size_t pub_der_len, const char *pbData,
                                          const size_t dataLen, const char *pbSignature, const size_t signLen,
                                          const int compatiable);
    /**
     * @brief 导出ECC签名公钥
     *
     * @param pubKey 输出缓冲区 要求是最少512个字节的大小，当pubKey是NULL时，keyLen将放回需要的缓冲区的大小
     * @param keyLen 实际公钥长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ExportECCPublicKey(char *pubKey, size_t *keyLen);

    /**
     * @brief 获取ECC签名
     *
     * @param conName 容器名(可选)
     * @param pbData 输出缓冲区 要求是最多512个字节的大小
     * @param dataLen 缓冲区长度 要求最大是512
     * @param signData 输出缓冲区 要求是至少512个字节的大小
     * （base64编码的数据），当signData是NULL时，signLen将返回需要的缓冲区的大小
     * @param signLen 签名长度，传入时是签名缓冲区大小，传出时是实际的签名大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetECCSignData(const char *conName, const char *pbData, const size_t dataLen, char *signData,
                                    size_t *signLen);
    /**
     * @brief 获取ECC签名(包含符合GMT0016签名格式)
     *
     * @param conName 容器名(可选)
     * @param pbData 输出缓冲区 要求是最多512个字节的大小
     * @param dataLen 缓冲区长度 要求最大是512
     * @param signData 输出缓冲区 要求是至少512个字节的大小
     * （base64编码的数据），当signData是NULL时，signLen将返回需要的缓冲区的大小
     * @param signLen 签名长度，传入时是签名缓冲区大小，传出时是实际的签名大小
     * @param uid 用户id
     * @param uidLen 用户id长度
     * @param compatiable 兼容性标志 0：使用GMT0016签名格式 1：使用旧的逻辑（直接对原文做sm3运算，然后对运算结果做签名）
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetECCSignDataEx(const char *conName, const char *pbData, const size_t dataLen, char *signData,
                                      size_t *signLen, const unsigned char *uid, const size_t uidLen,
                                      const int compatiable);

    /**
     * @brief ECC验签
     *
     * @param conName 容器名(可选)
     * @param pbData 原始数据
     * @param dataLen 原始数据长度
     * @param pbSignature 签名后的数据
     * @param signLen 签名数据的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetECCVerify(const char *conName, const char *pbData, const size_t dataLen,
                                  const char *pbSignature, const size_t signLen);
    /**
     * @brief ECC验签（包含符合GMT0016签名格式)
     *
     * @param conName 容器名(可选)
     * @param pbData 原始数据
     * @param dataLen 原始数据长度
     * @param pbSignature 签名后的数据
     * @param signLen 签名数据的长度
     * @param uid 用户id
     * @param uidLen 用户id长度
     * @param compatiable 兼容性标志 0：使用GMT0016签名格式 1：使用旧的逻辑（直接对原文做sm3运算，然后对运算结果做签名）
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetECCVerifyEx(const char *conName, const char *pbData, const size_t dataLen,
                                    const char *pbSignature, const size_t signLen, const unsigned char *uid,
                                    const size_t uidLen, const int compatiable);

    /**
     * @brief  使用外部公钥验签
     *
     * @param  [IN] pub_der  der格式的sm2公钥
     * @param  [IN] pub_der_len der格式的sm2公钥的长度
     * @param  [IN] pbData   原始数据
     * @param  [IN] dataLen  原始数据长度
     * @param  [IN] pbSignature 签名后的数据
     * @param  [IN] signLen   签名数据的长度
     * @param  [IN] uid 用户id
     * @param  [IN] uidLen 用户id长度
     * @param  [IN] compatiable 兼容性标志 0：使用GMT0016签名格式
     * 1：使用旧的逻辑（直接对原文做sm3运算，然后对运算结果做签名）
     * @return * int
     */
    int DLLEXPORTAPI ExternalGetECCVerify(const unsigned char *pub_der, const size_t pub_der_len, const char *pbData,
                                          const size_t dataLen, const char *pbSignature, const size_t signLen,
                                          const unsigned char *uid, const size_t uidLen, const int compatiable);
    /**
     * @brief 计算hash（sm3）
     *
     * @param pbData 明文
     * @param pbLen 明文的长度
     * @param tag 单组或者多组计算 "1"单组  "0"多组
     * @param encData 哈希值 （base64编码的数据），当encData是NULL时，encLen将返回需要的缓冲区的大小
     * @param encLen 哈希值的长度，传入时是哈希值缓冲区大小，传出时是实际的哈希值的长度
     * @param alg 支持三种三种哈希算法类型，SM3 SHA1 SHA256
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI Hash(const char *pbData, const size_t pbLen, const char *tag, char *encData, size_t *encLen,
                          const char *alg);

    /**
     * @brief MAC校验
     *
     * @param pbData 明文
     * @param pbLen 明文的长度
     * @param tag 标记 tag="1"为单组校验，tag="0"为多组校验
     * @param encData 密文，当encData是NULL时，encLen将返回需要的缓冲区的大小
     * @param encLen 密文的长度，传入时是密文缓冲区大小，传出时是实际的密文大小
     * @param sessionKey 需要使用的会话秘钥
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI MacVerify(const char *pbData, const size_t pbLen, const char *tag, char *encData, size_t *encLen,
                               const char *sessionKey);

    /**
     * @brief 计算Hmac消息鉴别码
     *
     * @param pbData 明文
     * @param pbLen 明文的长度
     * @param tag 标记 tag="1"为单组校验，tag="0"为多组校验
     * @param encData 密文，当encData为NULL时，encLen将返回需要的缓冲区的大小
     * @param encLen 密文的长度，传入时是密文缓冲区大小，传出时是实际的密文大小
     * @param sessionKey 会话秘钥
     * @param alg 哈希算法类型，支持三种: SM3 SHA1 SHA256
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI HmacVerify(const char *pbData, const size_t pbLen, const char *tag, char *encData, size_t *encLen,
                                const char *sessionKey, const char *alg);

    /**
     * @brief 对Hmac消息鉴别码进行认证
     *
     * @param pbData 明文
     * @param pbLen 明文的长度
     * @param tag 标记 tag="1"为单组校验，tag="0"为多组校验
     * @param mac 消息认证码
     * @param sessionKey 会话秘钥
     * @param alg 哈希算法类型，支持三种: SM3 SHA1 SHA256
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI HmacChecking(const char *pbData, const size_t pbLen, const char *tag, const char *mac,
                                  const char *sessionKey, const char *alg);

    /**
     * @brief 会话加密
     *
     * @param ContainerName 容器名称
     * @param DerPk8PubKey der编码的pkcs8公钥数据
     * @param PubLen 公钥长度
     * @param AlgType 算法类型: 1:AES-128-ECB 2:SM4-128-ECB
     * @param PbData 要加密的数据
     * @param PbLen 数据的长度
     * @param EncSessionKey 使用公钥算法加密后的会话秘钥
     * @param EncKeyLen 加密后的会话秘钥长度 (输入时表示缓冲区长度，输出时表示实际长度)
     * @param EncPbData 加密后的数据，当EncPbData为NULL时，EncPbLen将返回需要的缓冲区的大小
     * @param EncPbLen 加密后的数据长度(输入时表示缓冲区长度，输出时表示实际长度)
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI EncryptForSession(const char *ContainerName, const unsigned char *DerPk8PubKey,
                                       const size_t PubLen, const int AlgType, const unsigned char *PbData,
                                       const size_t PbLen, unsigned char *EncSessionKey, size_t *EncKeyLen,
                                       unsigned char *EncPbData, size_t *EncPbLen);

    /**
     * @brief 算法类型
     * @beta 这是测试版对象或者方法
     */
    enum CommonAlgorithmType
    {
        COMM_ALG_AES,    ///< AES
        COMM_ALG_RSA,    ///< RSA
        COMM_ALG_SHA1,   ///< SHA1
        COMM_ALG_SHA256, ///< SHA256
        COMM_ALG_ECC,    ///< ECC
        COMM_ALG_SM2,    ///< SM2
        COMM_ALG_SM3,    ///< SM3
        COMM_ALG_SM4     ///< SM4
    };

    /**
     * @brief 公钥格式
     * @beta 这是测试版对象或者方法
     *
     */
    enum PubKeyFormat
    {
        PKF_SKF,           ///< SKF
        PKF_DER,           ///< DER
        PKF_PEM_NO_HEADER, ///< 没有头尾信息和换行的PEM格式
        PKF_PEM_STD,       ///< 标准的PEM格式
    };
    /**
     * @brief 公钥信息
     * @beta 这是测试版对象或者方法
     *
     */
    struct PubKeyInfo
    {
        unsigned char *key;          ///< 公钥数据
        size_t keyLen;               ///< 公钥数据长度
        CommonAlgorithmType algType; ///< 算法类型
        PubKeyFormat format;         ///< 公钥格式
        size_t bitLen;               ///< 公钥位长
    };

    /**
     * @brief 对称密钥信息
     * @beta 这是测试版对象或者方法
     *
     */
    struct KeyInfo
    {
        unsigned char *key;          ///< 密钥数据
        size_t keyLen;               ///< 密钥数据长度
        CommonAlgorithmType algType; ///< 算法类型
        size_t bitLen;               ///< 密钥位长
    };

    /**
     * @brief 构造一个PubKeyInfo对象
     * @beta 这是测试版对象或者方法
     *
     * @param pubKeyInfo
     * @param DerPk8PubKey
     * @param PubLen
     * @param format
     * @param algType
     * @return int
     */
    int DLLEXPORTAPI Construct_PubKeyInfo(PubKeyInfo *pubKeyInfo, const unsigned char *pubkey, const size_t PubLen,
                                          const PubKeyFormat format, const CommonAlgorithmType algType);
    /**
     * @brief 析构PubKeyInfo对象
     * @beta 这是测试版对象或者方法
     *
     * @param pubKeyInfo
     * @return * int
     */
    int DLLEXPORTAPI Destruct_PubKeyInfo(PubKeyInfo *pubKeyInfo);

    /**
     * @brief 简单字符串类
     * @beta 这是测试版对象或者方法
     *
     */
    struct SimpleString
    {
        char *data; ///< 数据
        size_t len; ///< 数据长度
    };
    /**
     * @brief 构造SimpleString对象
     * @beta 这是测试版对象或者方法
     *
     * @param simpleString
     * @param data
     * @param len
     * @return int
     */
    int DLLEXPORTAPI Construct_SimpleString(SimpleString *simpleString, const char *data, const size_t len);
    /**
     * @brief 析构SimpleString对象
     * @beta 这是测试版对象或者方法
     *
     * @param simpleString
     * @return int
     */
    int DLLEXPORTAPI Destruct_SimpleString(SimpleString *simpleString);

    /**
     * @brief 密文格式
     * @beta 这是测试版对象或者方法
     *
     */
    enum CipherFormat
    {
        CF_RAW,           ///< 原始数据
        CF_SKF,           ///< SKF
        CF_DER,           ///< DER
        CF_PEM_NO_HEADER, ///< 没有头尾信息和换行的PEM格式
        CF_PEM_STD        ///< 标准的PEM格式
    };
    /**
     * @brief 密文信息
     * @beta 这是测试版对象或者方法
     *
     */
    struct CipherInfo
    {
        unsigned char *data;         ///< 数据
        size_t len;                  ///< 数据长度
        CommonAlgorithmType algType; ///< 算法类型
        CipherFormat format;         ///< 密文格式
    };
    /**
     * @brief 构造CipherInfo对象
     * @beta 这是测试版对象或者方法
     *
     * @param cipherInfo
     * @param data
     * @param len
     * @param format
     * @param algType
     * @return int
     */
    int DLLEXPORTAPI Construct_CipherInfo(CipherInfo *cipherInfo, const unsigned char *data, const size_t len,
                                          const CipherFormat format, const CommonAlgorithmType algType);
    /**
     * @brief 析构CipherInfo对象
     * @beta 这是测试版对象或者方法
     *
     * @param cipherInfo
     * @return int
     */
    int DLLEXPORTAPI Destruct_CipherInfo(CipherInfo *cipherInfo);
    /**
     * @brief 会话加密
     * @beta 这是测试版对象或者方法
     *
     * @param containerName 容器名称
     * @param pubKeyInfo    公钥信息
     * @param algType       算法类型: 1:AES-128-ECB 2:SM4-128-ECB
     * @param data          要加密的数据
     * @param encKey        加密后的会话秘钥，当encKey的data成员为NULL时，encKey的len成员将返回需要的缓冲区的大小
     * @param encData       加密后的数据，当encData的data成员为NULL时，encData的len将返回需要的缓冲区的大小
     * @return int
     */
    int DLLEXPORTAPI EncryptForSessionEx(const char *containerName, const PubKeyInfo *pubKeyInfo,
                                         const CommonAlgorithmType algType, const SimpleString *data,
                                         CipherInfo *encKey, CipherInfo *encData);

    /**
     * @brief 解密会话
     *
     * @param ContainerName 容器名称
     * @param EncSessionKey 使用公钥算法加密后的会话秘钥
     * @param EncKeyLen 加密后的会话秘钥长度
     * @param AlgType 算法类型: 1:AES-128-ECB 2:SM4-128-ECB
     * @param EncPbData 加密后的数据
     * @param EncPbLen 加密后的数据长度
     * @param PbData 解密后的数据，当PbData为NULL时，PbLen将返回需要的缓冲区的大小
     * @param PbLen 解密后数据的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI DecryptForSession(const char *ContainerName, const unsigned char *EncSessionKey,
                                       const size_t EncKeyLen, const int AlgType, const unsigned char *EncPbData,
                                       const size_t EncPbLen, unsigned char *PbData, size_t *PbLen);

    /**
     * @brief 解密会话
     * @beta 这是测试版对象或者方法
     *
     * @param ContainerName    容器名称
     * @param EncSessionKey    使用公钥算法加密后的会话秘钥
     * @param AlgType          算法类型: 1:AES-128-ECB 2:SM4-128-ECB
     * @param EncPbData        加密后的数据
     * @param PbData           解密后的数据，当PbData的data成员为NULL时，PbData的len成员将返回需要的缓冲区的大小
     * @return int
     */
    int DLLEXPORTAPI DecryptForSessionEx(const char *ContainerName, const CipherInfo *EncSessionKey,
                                         const CommonAlgorithmType AlgType, const CipherInfo *EncPbData,
                                         SimpleString *PbData);

    ///< ----键值对管理接口---- >///
    /**
     * @brief 写键值对
     *
     * @param keyData key
     * @param keyLen key的长度
     * @param valueData value
     * @param valueLen value的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI WriteKeyValue(const char *keyData, const size_t keyLen, const char *valueData,
                                   const size_t valueLen);

    /**
     * @brief 获取键值
     *
     * @param keyData key
     * @param keyLen key的长度
     * @param valueData value，当valueData为NULL时，valueLen将返回需要的缓冲区的大小
     * @param valueLen value的长度，传入时是valueData缓冲区大小，传出时是实际的valueData大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetKeyValue(const char *keyData, const size_t keyLen, char *valueData, size_t *valueLen);

    /**
     * @brief 删除键值
     *
     * @param keyData key
     * @param keyLen key的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI DeleteKey(const char *keyData, const size_t keyLen);

    /**
     * @brief 获取键列表
     *
     * @param keyData key list
     * @param keyCount key的个数
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ListKey(char keyData[][1024], size_t *keyCount);

    /**
     * @brief 向key内写入数据量较大的文件  限制在40kb以内
     *
     * @param data 写入的文件数据指针
     * @param dataLen 私钥内容的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI lib_WriteFile(const char *data, size_t dataLen);

    /**
     * @brief 读取key内部的大文件
     *
     * @param data 读出的文件数据
     * @param dataLen 输入时表示缓冲区的大小，输出时表示读到地数据长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI lib_ReadFile(char *data, size_t *dataLen);

    ///< ----证书管理接口---- >///
    /**
     * @brief 导入证书
     *
     * @param conName 容器名(可选)
     * @param algType 算法类型
     * @param useType 使用类型
     * @param cert 证书字符串
     * @param certLen 证书字符串长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ImportCert(const char *conName, const char *algType, const char *useType, const char *cert,
                                const size_t certLen);

    /**
     * @brief 导出证书
     *
     * @param conName 容器名(可选)
     * @param algType 算法类型
     * @param useType 使用类型
     * @param certData 证书字符串，当certData为NULL时，certLen将返回需要的缓冲区的大小
     * @param certLen 证书字符串长度,传入时是证书字符串缓冲区大小，传出时是实际的证书字符串长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ExportCert(const char *conName, const char *algType, const char *useType, char *certData,
                                size_t *certLen);

    /**
     * @brief 导出公钥
     *
     * @param algType 算法类型 SM2/RSA
     * @param useType 使用类型 Encrypt/Sign
     * @param conName 容器名(可选),如果指定了容器名，会判断容器类型和传入的算法类型;如果容器不存在，会生成一个新的容器，
     *                算法类型根据传入的算法类型指定，生成的容器没有加密密钥对，如果此时要导出加密密钥对，这时就会调用失败
     * @param pubBuf 公钥字符串，当pubBuf为NULL时，pubLen将返回需要的缓冲区的大小
     * @param pubLen 公钥字符串长度，传入时是公钥字符串缓冲区大小，传出时是实际的公钥字符串大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ExportPublicKey(const char *algType, const char *useType, const char *conName, char *pubBuf,
                                     size_t *pubLen);

    /**
     * @brief 导入RSA加密证书
     *
     * @param ContainerName 容器名称（该容器是已经存在的RSA容器）
     * @param WrappedKey 被签名密钥加密的对称密钥
     * @param WrappedKeyLen 加密后的对称密钥的长度
     * @param EncryptKeyPair 被对称密钥加密的rsa密钥，密钥符合pkcs#1 v2.1格式
     * @param KeyLen 加密后的rsa密钥长度
     * @param cert  签名证书（可选）
     * @param certLen       签名证书长度（可选）
     * @param EncryptCert 加密证书
     * @param EncryptCertLen  加密证书长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ImportRSAEncryptCertificate(const char *ContainerName, const unsigned char *WrappedKey,
                                                 const size_t WrappedKeyLen, const unsigned char *EncryptKeyPair,
                                                 const size_t KeyLen, const unsigned char *cert, const size_t certLen,
                                                 const unsigned char *EncryptCert, const size_t EncryptCertLen);

    /**
     * @brief 导入ECC加密证书
     *
     * @param ContainerName 容器名称（该容器是已经存在的ECC容器）
     * @param WrappedKey 被签名密钥加密的对称密钥
     * @param WrappedKeyLen 加密后的对称密钥的长度
     * @param EncryptKeyPair 被对称密钥加密的ECC密钥(加密的是ecc私钥中的大数)
     * @param KeyLen 加密后的ecc密钥长度
     * @param cert  签名证书（可选）
     * @param certLen       签名证书长度（可选）
     * @param EncryptCert 加密证书
     * @param EncryptCertLen  加密证书长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ImportECCEncryptCertificate(const char *ContainerName, const unsigned char *WrappedKey,
                                                 const size_t WrappedKeyLen, const unsigned char *EncryptKeyPair,
                                                 const size_t KeyLen, const unsigned char *cert, const size_t certLen,
                                                 const unsigned char *EncryptCert, const size_t EncryptCertLen);

    /**
     * @brief 枚举容器列表
     *
     * @param listBuf 当listBuf为NULL时，listBufSize将返回需要的缓冲区的大小
     * @param listBufSize (输入时表示缓冲区长度，输出时表示实际大小；容器名称之间以‘\0’间隔)
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI EnumContainerList(char *listBuf, size_t *listBufSize);

    /**
     * @brief UKey证书信息结构体
     *
     */
    struct _UKEY_CERT_INFO
    {
        char containerName[32]; ///< 容器名称
        char containerType[16]; ///< 容器类型
        char encrypt[32];       ///< 加密证书名称
        char sign[32];          ///< 签名证书名称
    };

    /**
     * @brief UKeyCertInfo
     *
     */
    typedef struct _UKEY_CERT_INFO UKeyCertInfo;

    /**
     * @brief PUKeyCertInfo
     *
     */
    typedef struct _UKEY_CERT_INFO *PUKeyCertInfo;

    /**
     * @brief 枚举证书列表
     *
     * @param certList 证书列表 由于硬件限制，最多枚举16个容器
     * @param listSize 容器个数 输入时表示UKeyCertInfo个数，输出时表示实际UKeyCertInfo个数
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI EnumCertList(UKeyCertInfo certList[16], size_t *listSize);

    ///< ----访问控制接口---- >///
    /**
     * @brief 初始化Ukey，重新生成应用和容器，将管理员PIN和用户PIN都设置为默认的 DEFAULT_PIN "12345678"
     *
     * @note 这个接口主要时用于有些key的pin被锁死无法使用的情况，重新初始化后，ukey内部之前的数据会被
     *       全部删除，然后重新生成新的数据
     *
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI InitUkey();
    /**
     * @brief 验证用户PIN
     *
     * @param userPIN 用户PIN
     * @param expire_to PIN正确验证后的过期时间
     * @param retryCount PIN验证错误后的剩余尝试次数
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI VerifyUserPIN(const char *userPIN, time_t *expire_to, unsigned int *retryCount);

    /**
     * @brief 修改用户PIN
     *
     * @param oldPIN 用户PIN
     * @param newPIN 用户新PIN
     * @param retryCount PIN验证错误后的剩余尝试次数
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ChangeUserPIN(const char *oldPIN, const char *newPIN, unsigned int *retryCount);

    /**
     * @brief 生成用户挑战码
     *
     * @param codeBuf 挑战码，当codeBuf是NULL时，bufLen将返回需要的缓冲区的大小
     * @param bufLen 挑战码长度，传入时是挑战码缓冲区大小，传出时是实际的挑战码大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GenerateUserCode(char *codeBuf, size_t *bufLen);

    /**
     * @brief 解锁用户PIN
     *
     * @param userCode 挑战码
     * @param codeLen 挑战码长度
     * @param userData 应答码
     * @param dataLen 应答码长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI RemoteUnblockUserPIN(const char *userCode, const size_t codeLen, const char *userData,
                                          const size_t dataLen);

    /////////////////////////////////////////////////////////////////////////////////////////
    ///< #下面的方法由于不符合skf标准已被删除，请不要再使用# >///
    /**
     * @brief RSA加密
     * @deprecated 新的版本中已删除该方法
     *
     * @param pub 公钥 （pem格式的公钥）
     * @param pubLen 公钥长度
     * @param pbData 明文
     * @param pbLen 明文的长度
     * @param encData 密文，当encData是NULL时，encLen将返回需要的缓冲区的大小
     * @param encLen 密文的长度,传入时是密文缓冲区大小，传出时是实际的密文大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI RSAEncrypt(const char *pub, const size_t pubLen, const char *pbData, const size_t pbLen,
                                char *encData, size_t *encLen);

    /**
     * @brief RSA解密
     * @deprecated 新的版本中已删除该方法
     *
     * @param pri 私钥 （pem格式的私钥）
     * @param priLen 私钥长度
     * @param pbData 密文
     * @param pbLen 密文的长度
     * @param decData 明文，当decData是NULL时，decLen将返回需要的缓冲区的大小
     * @param decLen 明文的长度，传入时是明文缓冲区大小，传出时是实际的明文大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI RSADecrypt(const char *pri, const size_t priLen, const char *pbData, const size_t pbLen,
                                char *decData, size_t *decLen);

    /**
     * @brief 导入ECC秘钥对
     * @deprecated 新的版本中已删除该方法
     *
     * @param ECCkeypair 秘钥对（格式：X|Y|d）
     * @param keyLen 秘钥对长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ImportECCKeyPair(const char *ECCkeypair, const size_t keyLen);

    /**
     * @brief ECC加密
     * @deprecated 新的版本中已删除该方法
     *
     * @param pub ecc公钥 (公钥为sm2原始公钥（裸数据，未经过der编码）)
     * @param pubLen ecc公钥长度
     * @param tag 类型
     * @param pbData 明文
     * @param pbLen 明文的长度
     * @param enc 密文 （未经过der编码），当enc是NULL时，encLen将返回需要的缓冲区的大小
     * @param encLen 密文长度，传入时是密文缓冲区大小，传出时是实际的密文大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ECCEncrypt(const char *pub, const size_t pubLen, const char *pbData, const size_t pbLen,
                                const char *tag, char *enc, size_t *encLen);

    /**
     * @brief ECC解密
     * @deprecated 新的版本中已删除该方法
     *
     * @param pri ecc私钥  (私钥为sm2原始私钥（裸数据，未经过der编码）)
     * @param priLen ecc私钥长度
     * @param tag 类型
     * @param pbData 密文 （未经过der编码）
     * @param pbLen 密文的长度
     * @param data 明文，当data是NULL时，encLen将返回需要的缓冲区的大小
     * @param dLen 明文的长度，传入时是明文缓冲区大小，传出时是实际的明文大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ECCDecrypt(const char *pri, const size_t priLen, const char *pbData, const size_t pbLen,
                                const char *tag, char *data, size_t *dLen);

    /**
     * @brief ECC签名
     * @deprecated 新的版本中已删除该方法
     *
     * @param pri ecc私钥 (原始私钥数据)
     * @param priLen ecc私钥长度
     * @param pbData 明文
     * @param pbLen 明文的长度
     * @param signData 密文 （未经过der编码），当signData是NULL时，dataLen将返回需要的缓冲区的大小
     * @param dataLen 密文的长度，传入时是密文缓冲区大小，传出时是实际的密文大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ECCSignData(const char *pri, const size_t priLen, const char *pbData, const size_t pbLen,
                                 char *signData, unsigned int *dataLen);

    /**
     * @brief ECC验签
     * @deprecated 新的版本中已删除该方法
     *
     * @param pub ecc公钥  (公钥为sm2原始公钥（裸数据，未经过der编码）)
     * @param pubLen ecc公钥长度
     * @param pbData 明文
     * @param pbLen 明文的长度
     * @param signData 密文 （未经过der编码），当signData是NULL时，signLen将返回需要的缓冲区的大小
     * @param signLen 密文的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ECCVerify(const char *pub, const size_t pubLen, const char *pbData, const size_t pbLen,
                               const char *signData, const size_t signLen);

    /**
     * @brief ECC内部加密
     * @deprecated 新的版本中已删除该方法
     *
     * @param tag 类型
     * @param pbData 明文
     * @param pbLen 明文的长度
     * @param enc 密文 （未经过der编码），当enc是NULL时，encLen将返回需要的缓冲区的大小
     * @param encLen 密文长度，传入时是密文缓冲区大小，传出时是实际的密文大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI InternalECCEncrypt(const char *pbData, const size_t pbLen, const char *tag, char *enc,
                                        size_t *encLen);

    /**
     * @brief ECC内部解密
     * @deprecated 新的版本中已删除该方法
     *
     * @param tag 类型
     * @param pbData 密文 （未经过der编码）
     * @param pbLen 密文的长度
     * @param data 明文，当data是NULL时，dLen将返回需要的缓冲区的大小
     * @param dLen 明文的长度，传入时是明文缓冲区大小，传出时是实际的明文大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI InternalECCDecrypt(const char *pbData, const size_t pbLen, const char *tag, char *data,
                                        size_t *dLen);

    /**
     * @brief 导入ECC(SM2)私钥至文件
     * @deprecated 新的版本中已删除该方法
     *
     * @param sm2Pri SM2私钥（pem格式）
     * @param sm2PriLen SM2私钥的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ImportECCKeyFile(const char *sm2Pri, const size_t sm2PriLen);

    /**
     * @brief 导入RSA秘钥对(导入加密密钥对到文件)
     * @deprecated 新的版本中已删除该方法
     *
     * @param RSAkeypair 秘钥对
     * @param keyLen 秘钥对长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ImportRSAKeyPair(const char *RSAkeypair, const size_t keyLen);

    /**
     * @brief 导入RSA秘钥对(导入签名密钥对到文件)
     * @deprecated 新的版本中已删除该方法
     *
     * @param RSAkeypair 秘钥对
     * @param keyLen 秘钥对长度
     * @param keyType 秘钥对类型
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ImportExtRSAKeyPair(const char *RSAkeypair, const size_t keyLen, const int keyType);

    /**
     * @brief 获取RSA签名（通过导入到内部的rsa密钥对生成签名）
     * @deprecated 新的版本中已删除该方法
     *
     * @param pbData 要签名的数据 要求是最多245个字节的大小
     * @param dataLen 签名数据的长度 要求是最大245
     * @param signData 输出缓冲区 要求是至少512个字节的大小，当signData是NULL时，signLen将返回需要的缓冲区的大小
     * @param signLen 签名长度，传入时是输出的签名缓冲区大小，传出时是实际的签名大小
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI GetRSASignDataEx(const char *pbData, const size_t dataLen, char *signData, size_t *signLen);

    /**
     * @brief 导入外部（自定义）签名证书
     * @deprecated 新的版本中已删除该方法
     *
     * @param cert 证书内容
     * @param certLen 证书内容长度
     * @param algType 算法类型：1:rsa 2:sm2
     * @param key 私钥
     * @param keyLen 私钥内容的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ImportCustomSignCert(const char *cert, const size_t certLen, const unsigned char algType,
                                          const char *key, const size_t keyLen);

    /**
     * @brief 导入外部（自定义）加密证书
     * @deprecated 新的版本中已删除该方法
     *
     * @param cert 证书内容
     * @param certLen 证书内容长度
     * @param algType 算法类型：1:rsa 2:sm2
     * @param key 私钥
     * @param keyLen 私钥内容的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ImportCustomEncryptCert(const char *cert, const size_t certLen, const unsigned char algType,
                                             const char *key, const size_t keyLen);

    /**
     * @brief 导出外部（自定义）签名证书
     * @deprecated 新的版本中已删除该方法
     *
     * @param algType 算法类型：1:rsa 2:sm2
     * @param cert 证书缓冲区，当cert是NULL时，certLen将返回需要的缓冲区的大小
     * @param certLen 传入时是缓冲区缓大小，传出时是证书内容的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ExportCustomSignCert(const unsigned char algType, char *cert, size_t *certLen);

    /**
     * @brief 导出外部（自定义）加密证书
     * @deprecated 新的版本中已删除该方法
     *
     * @param algType 算法类型：1:rsa 2:sm2
     * @param cert 证书缓冲区，当cert是NULL时，certLen将返回需要的缓冲区的大小
     * @param certLen 传入时是缓冲区缓大小，传出时是证书内容的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ExportCustomEncryptCert(const unsigned char algType, char *cert, size_t *certLen);

    /**
     * @brief 生成用于外部（自定义）签名证书的签名
     * @deprecated 新的版本中已删除该方法
     *
     * @param algType 算法类型：1:rsa 2:sm2
     * @param data 待签名内容
     * @param dataLen 代签名内容的长度
     * @param sig 签名缓冲区，当sig为NULL时，sigLen将返回需要的缓冲区的大小
     * @param sigLen 传入时是签名缓冲区大小，传出时是签名内容的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI SignForCustomSignCert(const unsigned char algType, const char *data, const size_t dataLen,
                                           char *sig, size_t *sigLen);

    /**
     * @brief 生成用于外部（自定义）加密证书的签名
     * @deprecated 新的版本中已删除该方法
     *
     * @param algType 算法类型：1:rsa 2:sm2
     * @param data 待签名内容
     * @param dataLen 代签名内容的长度
     * @param sig 签名缓冲区，当sig为NULL时，sigLen将返回需要的缓冲区的大小
     * @param sigLen 传入时是签名缓冲区大小，传出时是签名内容的长度
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI SignForCustomEncryptCert(const unsigned char algType, const char *data, const size_t dataLen,
                                              char *sig, size_t *sigLen);

    ///////////////////////////////////////////////////////////////////////////////////////////////////////
    ///<----以下方法在未来版本中可能会被删除，请不要在生产环境中使用---->///
    /**
     * @brief 使用SM4算法和密钥对数据加密
     * @deprecated 新的版本中可能会删除该方法
     *
     * @param algType 算法类型：1: SGD_SMS4_ECB   2: SGD_SMS4_CBC   3: SGD_SMS4_CFB   4:SGD_SMS4_OFB
     * @param data 明文数据
     * @param dataLen 明文数据长度
     * @param key 密钥值，24字节base64编码值
     * @param base64EncryData 密文数据缓冲区
     * 密文会被转为base64字符，数据长度大于明文长度，当base64EncryData为NULL时，base64EncryDataLen将返回需要的缓冲区的大小
     * @param base64EncryDataLen 传入时代表密文数据缓冲区大小，传出为密文后数据长度
     * @param IV 初始化IV值   16个字节的数据用于加密和解密，ECB模式该参数不影响加解密结果
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ExternalSM4Encrypt(const size_t algType, const char *key, const char *data, const size_t dataLen,
                                        char *base64EncryData, size_t *base64EncryDataLen, const char *IV);

    /**
     * @brief 使用SM4算法和密钥对base64密文数据解密
     * @deprecated 新的版本中可能会删除该方法
     *
     * @param  algType     算法类型：1: SGD_SMS4_ECB   2: SGD_SMS4_CBC   3: SGD_SMS4_CFB 4: SGD_SMS4_OFB
     * @param data                base64密文数据           最大1024字节
     * @param dataLen            base64密文数据 长度  最大1024
     * @param key                  密钥值，24字节base64编码值
     * @param DecData                 明文数据缓冲区 最大1024字节，当DecData为NULL时，DecDataLen将返回需要的缓冲区的大小
     * @param DecDataLen            传入时代表明文数据缓冲区大小，传出为明文数据长度
     * @param IV 初始化IV值             16个字节的数据用于加密和解密，ECB模式该参数不影响加解密结果
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI ExternalSM4Decrypt(const size_t algType, const char *key, const char *data, const size_t dataLen,
                                        char *DecData, size_t *DecDataLen, char *IV);

    /**
     * @brief 向Ukey中预置带有keyid标识的SM4密钥
     * @deprecated 新的版本中可能会删除该方法
     *
     * @param key     密钥值， 24字节base64编码值
     * @param keyid   keyid值，8字节字符串 例："00000001"
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI HWriteSm4Key(const char *key, const char *keyid);

    /**
     * @brief 更新ukey中对应keyid标识的SM4密钥
     *
     * @param key     密钥值， 24字节base64编码值
     * @param keyid   keyid值，8字节字符串 例："00000001"
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI HUpdateSm4Key(const char *key, const char *keyid);

    /**
     * @brief 删除ukey中对应keyid标识的SM4密钥
     * @deprecated 新的版本中可能会删除该方法
     *
     * @param keyid   keyid值，8字节字符串 例："00000001"
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI HDeleteSm4Key(const char *keyid);

    /**
     * @brief 使用SM4算法和密钥ID对数据加密
     * @deprecated 新的版本中可能会删除该方法
     *
     * @param algType 算法类型：1: SGD_SMS4_ECB   2: SGD_SMS4_CBC   3: SGD_SMS4_CFB   4:SGD_SMS4_OFB
     * @param data 明文数据          最大512字节
     * @param dataLen 明文数据长度  最大512
     * @param keyid 密钥ID，8字节字符串 例："00000001"
     * @param EncData 密文数据缓冲区
     * 密文会被转为base64字符，数据长度大于明文长度，最大1024字节，当EncData为NULL时，EncDataLen将返回需要的缓冲区的大小
     * @param EncDataLen 传入时代表密文数据缓冲区大小，传出为base64密文数据长度
     * @param IV 初始化IV值   16个字节的数据用于加密和解密，ECB模式该参数不影响加解密结果
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI SM4KeyIdEncrypt(const size_t algType, const char *keyid, const char *data, const size_t dataLen,
                                     char *EncData, size_t *EncDataLen, char *IV);

    /**
     * @brief 使用SM4算法和密钥ID对base64密文数据解密
     * @deprecated 新的版本中可能会删除该方法
     *
     * @param algType     算法类型：1: SGD_SMS4_ECB   2: SGD_SMS4_CBC   3: SGD_SMS4_CFB 4:SGD_SMS4_OFB
     * @param data         base64密文数据
     * @param dataLen     base64密文数据 长度
     * @param keyid         密钥ID，8字节字符串 例："00000001"
     * @param DecData          明文数据缓冲区，长度： ((明文长度 / 16) + 1)*16  字节，当DecData为NULL时，
     *                          DecDataLen将返回需要的缓冲区的大小
     * @param DecDataLen    传入时代表明文数据缓冲区大小，传出为明文数据长度。
     *                      如果解密失败是因为缓冲区不足，该参数的值为需要提供的缓冲区的大小
     * @param IV 初始化IV值       16个字节的数据用于加密和解密，ECB模式该参数不影响加解密结果
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI SM4KeyIdDecrypt(const size_t algType, const char *keyid, const char *data, const size_t dataLen,
                                     char *DecryData, size_t *DecryDataLen, char *IV);

    /**
     * @brief 向UKEY中绑定本机MAC和CPUID后6位拼接的hex字符
     * @deprecated 新的版本中可能会删除该方法
     *
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI WriteMacCpuID();

    /**
     * @brief 验证ukey中的存储的MAC和CPUID是否和本机一致
     * @deprecated 新的版本中可能会删除该方法
     *
     * @return 状态码，参考ErrorCode文档说明
     * @retval int
     */
    int DLLEXPORTAPI VerifyMacCpuID();

#ifdef __cplusplus
}
#endif
#endif
