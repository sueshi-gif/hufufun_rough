// skf-simulator.js - SKF 设备模拟模块

let _connected = false;
let _connectedDevice = null;

export function enumDevices() {
  return ['SKF-UKEY-001', 'SKF-UKEY-002'];
}

export async function connectDevice(name) {
  await new Promise(r => setTimeout(r, 500));
  if (!name) throw new Error('设备名不能为空');
  const devices = enumDevices();
  if (!devices.includes(name)) throw new Error('设备不存在: ' + name);
  _connected = true;
  _connectedDevice = name;
  return '已连接: ' + name;
}

export function verifyPIN(pin) {
  if (!_connected) throw new Error('设备未连接');
  return pin === '12345678';
}

export function getContainerList() {
  if (!_connected) throw new Error('设备未连接');
  return ['AnDangECCContainer', 'AnDangRSAContainer'];
}

export function disconnect() {
  _connected = false;
  _connectedDevice = null;
}
