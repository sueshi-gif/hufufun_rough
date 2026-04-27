// crypto-utils.js
// TODO: 实现并导出以下三个函数

export function bytesToHex(uint8Array) {
  // TODO: 把 Uint8Array 转成十六进制字符串
  // 提示：每个字节转成两位十六进制，不足补零
  // 可用 b.toString(16).padStart(2, '0')
}

export function hexToBytes(hexString) {
  // TODO: 把十六进制字符串转回 Uint8Array
  // 提示：每两个字符一组，parseInt(str, 16)
}

export function randomBytes(length) {
  // TODO: 生成 length 个随机字节
  // 提示：用 crypto.getRandomValues(new Uint8Array(length))
  // 思考：为什么不用 Math.random()？
}
