import { FONT_CATALOG, FONT_STARTER, fontInfo, type DecoFont, type FontLang } from "./booth/fonts";

/** 내 글씨체: mine 은 받아 둔 것(보이는 순서), fav 는 즐겨찾기, names 는 내가 붙인 이름 */
export type FontPrefs = { mine: DecoFont[]; fav: DecoFont[]; names: Partial<Record<DecoFont, string>> };
export const FONT_DEFAULT: FontPrefs = { mine: FONT_STARTER, fav: [], names: {} };
export const FONT_NAME_MAX = 14;

const known = (v: unknown): DecoFont[] => (Array.isArray(v) ? [...new Set(v)].filter((f): f is DecoFont => FONT_CATALOG.includes(f as DecoFont)) : []);
export function normalizeFonts(v: unknown): FontPrefs {
  if (!v || typeof v !== "object") return FONT_DEFAULT;
  const o = v as Record<string, unknown>;
  const mine = known(o.mine);
  if (!mine.length) return FONT_DEFAULT;
  const names = Object.entries((o.names && typeof o.names === "object" ? o.names : {}) as Record<string, unknown>).filter(([f, n]) => FONT_CATALOG.includes(f as DecoFont) && typeof n === "string" && n.trim());
  return { mine, fav: known(o.fav).filter((f) => mine.includes(f)), names: Object.fromEntries(names.map(([f, n]) => [f, (n as string).slice(0, FONT_NAME_MAX)])) };
}

export const addFont = (p: FontPrefs, f: DecoFont): FontPrefs => (p.mine.includes(f) ? p : { ...p, mine: [...p.mine, f] });
/** 하나는 남김 */
export const removeFont = (p: FontPrefs, f: DecoFont): FontPrefs => (p.mine.length < 2 ? p : { ...p, mine: p.mine.filter((x) => x !== f), fav: p.fav.filter((x) => x !== f) });
export const toggleFav = (p: FontPrefs, f: DecoFont): FontPrefs => ({ ...p, fav: p.fav.includes(f) ? p.fav.filter((x) => x !== f) : [...p.fav, f] });
export function moveFont(p: FontPrefs, f: DecoFont, by: -1 | 1): FontPrefs {
  const i = p.mine.indexOf(f);
  const to = i + by;
  if (i < 0 || to < 0 || to >= p.mine.length) return p;
  const mine = [...p.mine];
  [mine[i], mine[to]] = [mine[to], mine[i]];
  return { ...p, mine };
}
/** 비우면 원래 이름으로 */
export function renameFont(p: FontPrefs, f: DecoFont, name: string): FontPrefs {
  const names = { ...p.names };
  const n = name.trim().slice(0, FONT_NAME_MAX);
  if (n && n !== fontInfo(f).label) names[f] = n;
  else delete names[f];
  return { ...p, names };
}
export const fontName = (p: FontPrefs, f: DecoFont) => p.names[f] ?? fontInfo(f).label;
/** 고르는 줄에 보일 것: 즐겨찾기 먼저. now 는 지금 쓰는 글씨체라 지웠어도 맨 앞에 보임 */
export function pickable(p: FontPrefs, lang: FontLang | "all", now?: DecoFont): DecoFont[] {
  const list = [...p.mine.filter((f) => p.fav.includes(f)), ...p.mine.filter((f) => !p.fav.includes(f))].filter((f) => lang === "all" || fontInfo(f).lang === lang);
  return now && !p.mine.includes(now) ? [now, ...list] : list;
}
