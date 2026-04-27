// skf-simulator.js
// TODO: 实现并导出 SKF 设备模拟函数

// 思考：怎么管理"已连接"的状态？未连接时其他方法应该报错。

export function enumDevices() {
  // TODO: 返回一个模拟设备名数组
}

export async function connectDevice(name) {
  // TODO: 模拟异步连接（500ms延迟）
  // - 如果设备名不在列表中，抛出错误
  // - 连接成功后设置"已连接"状态
  // 提示：await new Promise(resolve => setTimeout(resolve, 500));
}

export function verifyPIN(pin) {
  // TODO: 模拟PIN验证
  // - 正确PIN是 "12345678"
  // - 未连接时抛出错误
}

export function getContainerList() {
  // TODO: 返回模拟容器列表
  // - 未连接时抛出错误
  // - 返回类似 ['AnDangECCContainer', 'AnDangRSAContainer']
}
