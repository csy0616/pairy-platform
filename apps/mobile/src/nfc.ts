import NfcManager, { Ndef, NfcTech } from "react-native-nfc-manager";

let started = false;
async function start() {
  if (!started) {
    await NfcManager.start();
    started = true;
  }
}

export async function nfcSupported() {
  try {
    return await NfcManager.isSupported();
  } catch {
    return false;
  }
}

export const cancelNfc = () => NfcManager.cancelTechnologyRequest().catch(() => {});

async function withTag<T>(message: string, work: () => Promise<T>): Promise<T> {
  await start();
  if (!(await NfcManager.isEnabled())) throw new Error("NFC_OFF");
  await cancelNfc(); // 앞에서 끝나지 않은 읽기가 있으면 정리
  try {
    await NfcManager.requestTechnology(NfcTech.Ndef, { alertMessage: message });
    return await work();
  } finally {
    await cancelNfc();
  }
}

export const readNfcUrl = (message: string) =>
  withTag(message, async () => {
    const tag = await NfcManager.getTag();
    for (const r of tag?.ndefMessage ?? []) {
      if (Ndef.isType(r, Ndef.TNF_WELL_KNOWN, Ndef.RTD_URI)) return { url: Ndef.uri.decodePayload(Uint8Array.from(r.payload as number[])) };
    }
    return { url: null };
  });

export const writeNfcUrl = (url: string, message: string) =>
  withTag(message, async () => {
    await NfcManager.ndefHandler.writeNdefMessage(Ndef.encodeMessage([Ndef.uriRecord(url)]));
    return null;
  });
