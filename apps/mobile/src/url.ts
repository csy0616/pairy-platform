import Constants from "expo-constants";

export const WEB_URL: string = (Constants.expoConfig?.extra?.webUrl as string | undefined) ?? "http://localhost:3000";
const ORIGIN = new URL(WEB_URL).origin;

export function isOurs(url: string | undefined | null) {
  try {
    return !!url && new URL(url).origin === ORIGIN;
  } catch {
    return false;
  }
}

/** 푸시 · 앱 링크로 받은 주소 -> 우리 화면 주소. 다른 사이트면 null */
export function toAppUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  try {
    const u = value.startsWith("/") ? new URL(value, ORIGIN) : new URL(value);
    if (u.protocol === "pairy:") return new URL(`/${u.host}${u.pathname}`.replace(/\/+$/, "") + u.search, ORIGIN).href;
    return u.origin === ORIGIN ? u.href : null;
  } catch {
    return null;
  }
}
