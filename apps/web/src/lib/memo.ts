// 메모지 · 폴더 · 종이 소품 (다이어리와 그룹 스티커북이 같이 씀). 그리기는 lib/memo-draw.ts

export const MEMOS = {
  spring: { label: "모눈 노트", aspect: 0.8, title: false },
  dotfolder: { label: "도트 폴더", aspect: 1.24, title: true },
  tabfolder: { label: "레이스 폴더", aspect: 1.3, title: true },
  ribbonfolder: { label: "리본 봉투", aspect: 1.3, title: true },
  order: { label: "Today list", aspect: 0.74, title: true },
  shop: { label: "영수증", aspect: 0.62, title: true },
  pass: { label: "빈 티켓", aspect: 2.4, title: true },
  member: { label: "멤버 카드", aspect: 1.58, title: true },
  calendar: { label: "달력", aspect: 0.86, title: true },
  stamp: { label: "우표", aspect: 0.8, title: true },
  rosette: { label: "주름 로제트", aspect: 0.649, title: true },
  cockade: { label: "고리 로제트", aspect: 0.649, title: true },
  bowbadge: { label: "진주 로제트", aspect: 0.633, title: true },
  lacebadge: { label: "레이스 로제트", aspect: 0.658, title: true },
  award: { label: "상장 로제트", aspect: 0.42, title: true },
  glassfolder: { label: "투명 폴더", aspect: 1.26, title: true },
  playlist: { label: "플리 영수증", aspect: 0.6, title: true },
  diner: { label: "주문표", aspect: 0.6, title: true },
  tearoff: { label: "떼어 가는 쪽지", aspect: 0.94, title: true },
  dayzoom: { label: "달력 한 칸", aspect: 1, title: true },
  calculator: { label: "계산기", aspect: 0.694, title: true },
  switches: { label: "스위치", aspect: 1.44, title: false },
  basket: { label: "바구니", aspect: 1.22, title: false },
  player: { label: "MP3", aspect: 1.483, title: true },
  keycaps: { label: "키캡", aspect: 1.6, title: false },
  gems: { label: "큐빅 글씨", aspect: 1.9, title: false },
  chrome: { label: "크롬 글씨", aspect: 1.9, title: false },
  library: { label: "대출 카드", aspect: 0.7, title: true },
  vellum: { label: "겹친 종이", aspect: 0.8, title: true },
  invite: { label: "초대장", aspect: 1, title: true },
} as const;
export type MemoId = keyof typeof MEMOS;
export const MEMO_TRAY: { label: string; ids: MemoId[] }[] = [
  { label: "종이", ids: ["order", "playlist", "shop", "library", "vellum", "stamp", "diner", "tearoff", "dayzoom", "calendar", "spring", "pass", "member"] },
  { label: "글씨", ids: ["gems", "chrome", "keycaps"] },
  { label: "물건", ids: ["calculator", "player", "switches", "basket"] },
  { label: "폴더", ids: ["tabfolder", "invite", "glassfolder", "ribbonfolder", "dotfolder"] },
  { label: "로제트", ids: ["bowbadge", "cockade", "rosette", "lacebadge", "award"] },
];

/** 종이색: base 바탕 · deep 줄과 장식 · ink 글씨 */
export const MEMO_TINTS = {
  pink: { label: "핑크", base: "#EBDBDD", deep: "#A6747F", ink: "#2B2024" },
  lilac: { label: "라일락", base: "#E3DBE8", deep: "#84709B", ink: "#32253F" },
  cream: { label: "크림", base: "#F0E8DA", deep: "#A0805B", ink: "#42301F" },
  mint: { label: "민트", base: "#DAE5DD", deep: "#648675", ink: "#1F3930" },
  blue: { label: "하늘", base: "#D9E1EB", deep: "#627E9D", ink: "#1F314A" },
  white: { label: "화이트", base: "#F8F6F4", deep: "#8D868B", ink: "#241F24" },
  black: { label: "블랙", base: "#232022", deep: "#CFA9B1", ink: "#F8F3F2" },
} as const;
export type MemoTint = keyof typeof MEMO_TINTS;

export const MEMO_TITLE_MAX = 14;
export const MEMO_TEXT_MAX = 100;
export type Memo = { style: MemoId; tint: MemoTint; title: string; text: string };
export const isMemo = (v: string | undefined): v is MemoId => !!v && v in MEMOS;
export const readMemo = (m: { style: string; tint?: string; title?: string; text?: string }): Memo => ({
  style: isMemo(m.style) ? m.style : "spring",
  tint: m.tint && m.tint in MEMO_TINTS ? (m.tint as MemoTint) : "pink",
  title: m.title ?? "",
  text: m.text ?? "",
});
/** Today list 에서 끝낸 줄 앞에 붙는 표시 */
export const DONE = "✓ ";
export const checkRows = (text: string) =>
  text.split("\n").map((l) => l.trim()).filter((l) => l.replace("✓", "").trim()).map((l) => ({ done: l.startsWith("✓"), text: l.replace(/^✓\s*/, "") }));
/** n번째 할 일의 체크를 켜고 끔 */
export const toggleRow = (text: string, n: number) =>
  checkRows(text).map((r, i) => (r.done !== (i === n) ? DONE : "") + r.text).join("\n");
export const memoLabel = (m: Pick<Memo, "style" | "title" | "text">) => [MEMOS[m.style].label, (m.title || m.text).trim() && `"${(m.title || m.text).trim().replaceAll(DONE, "")}"`].filter(Boolean).join(" ");
/** 붙였을 때 처음 크기 (판 가로의 비율) */
export const memoSize = (id: MemoId) => (MEMOS[id].aspect > 2 ? 0.74 : MEMOS[id].aspect > 1.15 ? 0.6 : 0.44);

/** 영수증 줄: "떡볶이 4,500" 처럼 숫자로 끝나면 오른쪽에 값으로 */
export function shopRows(text: string) {
  const rows = text.split("\n").map((l) => l.trim()).filter(Boolean).map((line) => {
    const m = /^(.*\S)\s+([\d,]+)원?$/.exec(line);
    return m ? { name: m[1], price: Number(m[2].replaceAll(",", "")) } : { name: line, price: null };
  });
  return { rows, total: rows.reduce((s, r) => s + (r.price ?? 0), 0) };
}

/** 달력 제목 "2027.1" 읽기. 못 읽으면 2027년 1월 */
export function readMonth(title: string) {
  const m = /^\s*(\d{4})\D+(\d{1,2})/.exec(title);
  const mo = Number(m?.[2] ?? 0);
  return m && mo >= 1 && mo <= 12 ? { y: Number(m[1]), mo } : { y: 2027, mo: 1 };
}
/** 달력 내용: "14 지우 생일" 처럼 날짜로 시작하는 줄만 */
export const dayNotes = (text: string) =>
  text.split("\n").flatMap((l) => {
    const m = /^\s*(\d{1,2})(?:일)?(?:\s+(.*))?$/.exec(l);
    return m && Number(m[1]) >= 1 && Number(m[1]) <= 31 ? [{ day: Number(m[1]), note: m[2]?.trim() ?? "" }] : [];
  });
/** "12.25" 또는 "2027.2.14" 읽기. 해가 없으면 2026년, 못 읽으면 12월 25일 */
export function readDay(title: string) {
  const n = (title.match(/\d+/g) ?? []).map(Number);
  const [y, mo, day] = n.length >= 3 ? n : [2026, ...n];
  const ok = mo >= 1 && mo <= 12 && day >= 1 && day <= new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return ok ? { y, mo, day } : { y: 2026, mo: 12, day: 25 };
}
/** 플리 영수증 줄: "첫눈 - 페어리 3:13" 처럼 끝에 시간이 있으면 초로 */
export const playRows = (text: string) =>
  text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = /^(.*\S)\s+(\d{1,2}):([0-5]\d)$/.exec(l);
    return m ? { name: m[1], sec: Number(m[2]) * 60 + Number(m[3]) } : { name: l, sec: null };
  });
