// 다이어리 책: 책상 · 표지 · 제본. 고른 값은 이 기기에만 저장 (테마처럼)

export const DESKS = {
  linen: "하얀 이불", blush: "핑크 이불", picnic: "피크닉 매트", stripe: "하늘 줄무늬", candy: "사탕 줄무늬", lace: "레이스 보", tile: "핑크 타일", whitewood: "하얀 책상", wood: "나무 책상", night: "까만 책상",
} as const;
export type DeskId = keyof typeof DESKS;
export const COVERS = { pink: "핑크 가죽", gingham: "깅엄", star: "별", cream: "크림 리넨", mint: "민트 가죽", denim: "데님", black: "블랙" } as const;
export type CoverId = keyof typeof COVERS;
/** 펼쳤을 때 가장자리로 보이는 표지 색 */
export const COVER_EDGE: Record<CoverId, string> = { pink: "#D99FB1", gingham: "#EFA6BE", star: "#EDB6C6", cream: "#D8CDBF", mint: "#93C8B6", denim: "#5E7CA6", black: "#1E1B1F" };
export const BINDS = { ring: "6공 링", wire: "스프링", thread: "실 제본" } as const;
export type BindId = keyof typeof BINDS;

export type BookPrefs = { desk: DeskId; cover: CoverId; bind: BindId };
export const DEFAULT_BOOK: BookPrefs = { desk: "linen", cover: "pink", bind: "ring" };
export function normalizeBook(raw: unknown): BookPrefs {
  const o = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof BookPrefs, unknown>>;
  const pick = <T extends object>(v: unknown, from: T, or: keyof T) => (typeof v === "string" && v in from ? (v as keyof T) : or);
  return { desk: pick(o.desk, DESKS, DEFAULT_BOOK.desk), cover: pick(o.cover, COVERS, DEFAULT_BOOK.cover), bind: pick(o.bind, BINDS, DEFAULT_BOOK.bind) };
}
export const deskUrl = (d: DeskId) => `/desks/${d}.webp`;
export const coverUrl = (c: CoverId) => `/covers/${c}.webp`;
