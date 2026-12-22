import { PermissionsAndroid, Platform } from "react-native";
import { BleManager, State, type Device, type Subscription } from "react-native-ble-plx";

let manager: BleManager | null = null;
let current: { device: Device; subs: Subscription[] } | null = null;
const SCAN_MS = 12_000;

async function allowed() {
  if (Platform.OS !== "android") return true;
  const P = PermissionsAndroid.PERMISSIONS;
  const need = Number(Platform.Version) >= 31 ? [P.BLUETOOTH_SCAN, P.BLUETOOTH_CONNECT] : [P.ACCESS_FINE_LOCATION];
  const r = await PermissionsAndroid.requestMultiple(need);
  return need.every((p) => r[p] === PermissionsAndroid.RESULTS.GRANTED);
}

/** 블루투스가 켜질 때까지 잠깐 기다림 (앱을 켠 직후에는 상태를 아직 모름) */
function poweredOn(m: BleManager) {
  return new Promise<void>((resolve, reject) => {
    const done = (e?: Error) => {
      clearTimeout(timer);
      sub.remove();
      if (e) reject(e);
      else resolve();
    };
    const timer = setTimeout(() => done(new Error("BLE_OFF")), 4000);
    const sub = m.onStateChange((s) => {
      if (s === State.PoweredOn) done();
      else if (s === State.PoweredOff || s === State.Unsupported) done(new Error("BLE_OFF"));
      else if (s === State.Unauthorized) done(new Error("BLE_DENIED"));
    }, true);
  });
}

function scan(m: BleManager, service: string, prefixes: string[]) {
  return new Promise<Device>((resolve, reject) => {
    const best: { d: Device | null } = { d: null };
    const finish = (e?: Error) => {
      clearTimeout(timer);
      clearTimeout(settle);
      m.stopDeviceScan();
      if (best.d && !e) resolve(best.d);
      else reject(e ?? new Error("BLE_NOT_FOUND"));
    };
    const timer = setTimeout(() => finish(), SCAN_MS);
    let settle: ReturnType<typeof setTimeout> | undefined;
    m.startDeviceScan([service], null, (error, d) => {
      if (error) return finish(error);
      if (!d) return;
      const name = d.localName ?? d.name ?? "";
      if (name && !prefixes.some((p) => name.startsWith(p))) return; // 같은 규격을 쓰는 다른 회사 기기는 뺌
      // 1.5초 동안 보이는 것 중 신호가 가장 센(= 가장 가까운) 키링
      if (!best.d || (d.rssi ?? -999) > (best.d.rssi ?? -999)) best.d = d;
      settle ??= setTimeout(() => finish(), 1500);
    });
  });
}

export async function connectBle(
  o: { service: string; notify: string; namePrefixes: string[] },
  onData: (base64: string) => void,
  onClosed: () => void,
): Promise<{ name: string }> {
  await disconnectBle();
  if (!(await allowed())) throw new Error("BLE_DENIED");
  manager ??= new BleManager();
  await poweredOn(manager);
  const found = await scan(manager, o.service, o.namePrefixes);
  const device = await found.connect({ requestMTU: 185, timeout: 10_000 });
  try {
    await device.discoverAllServicesAndCharacteristics();
  } catch (e) {
    await device.cancelConnection().catch(() => {});
    throw e;
  }
  const mine = { device, subs: [] as Subscription[] };
  current = mine;
  mine.subs.push(
    device.monitorCharacteristicForService(o.service, o.notify, (_e, c) => {
      if (c?.value) onData(c.value);
    }),
    device.onDisconnected(() => {
      if (current !== mine) return; // 우리가 끊은 것
      current = null;
      mine.subs.forEach((s) => s.remove());
      onClosed();
    }),
  );
  return { name: found.localName ?? found.name ?? "Pairy" };
}

export async function disconnectBle() {
  const c = current;
  if (!c) return;
  current = null;
  c.subs.forEach((s) => s.remove());
  await c.device.cancelConnection().catch(() => {});
}
