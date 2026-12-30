// 웹이 부탁한 일을 실제 기기 기능으로 연결

import { File, Paths } from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { setStatusBarStyle } from "expo-status-bar";
import { Linking, Share } from "react-native";
import type { NativeCallName, NativeCalls, NativeEvent, NativeReply, NativeRequest } from "@pairy/shared";
import { connectBle, disconnectBle } from "./ble";
import { cancelNfc, nfcSupported, readNfcUrl, writeNfcUrl } from "./nfc";
import { enablePush, pushState } from "./push";

type Send = (m: NativeReply | NativeEvent) => void;
type Handlers = { [K in NativeCallName]: (p: NativeCalls[K][0], send: Send) => Promise<NativeCalls[K][1]> };

const handlers: Handlers = {
  "push.state": pushState,
  "push.enable": enablePush,
  "push.settings": async () => {
    await Linking.openSettings();
    return null;
  },
  "nfc.supported": nfcSupported,
  "nfc.read": (p) => readNfcUrl(p.message),
  "nfc.write": (p) => writeNfcUrl(p.url, p.message),
  "nfc.cancel": async () => {
    await cancelNfc();
    return null;
  },
  "ble.connect": (p, send) =>
    connectBle(
      p,
      (base64) => send({ event: "ble.data", base64 }),
      () => send({ event: "ble.closed" }),
    ),
  "ble.disconnect": async () => {
    await disconnectBle();
    return null;
  },
  "file.share": async ({ name, mime, base64 }) => {
    const f = new File(Paths.cache, name.replace(/[^\w.가-힣-]/g, "_"));
    f.create({ overwrite: true });
    f.write(base64, { encoding: "base64" });
    try {
      await Sharing.shareAsync(f.uri, { mimeType: mime });
    } finally {
      f.delete(); // 사진을 캐시에 남기지 않음
    }
    return null;
  },
  "link.share": async ({ title, text, url }) => {
    await Share.share({ title, message: `${text}\n${url}` });
    return null;
  },
  "status.dark": async ({ dark }) => {
    setStatusBarStyle(dark ? "light" : "dark");
    return null;
  },
  haptic: async ({ kind }) => {
    if (kind === "light") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else await Haptics.notificationAsync(kind === "success" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
    return null;
  },
};

export async function handleMessage(raw: string, send: Send) {
  let req: NativeRequest;
  try {
    req = JSON.parse(raw) as NativeRequest;
  } catch {
    return;
  }
  if (typeof req?.id !== "number" || !Object.hasOwn(handlers, req.call)) return;
  try {
    const run = handlers[req.call] as (p: unknown, send: Send) => Promise<unknown>;
    send({ id: req.id, ok: true, value: await run(req.payload, send) });
  } catch (e) {
    send({ id: req.id, ok: false, error: e instanceof Error ? e.message || e.name : String(e) });
  }
}
