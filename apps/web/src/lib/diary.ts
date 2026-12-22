// 다이어리 하루 한 장의 내용: 사진 틀 · 영수증 · 티켓 · 테이프 · 배경 · 배치 (그리기는 lib/diary-draw.ts)

import type { DayReceipt } from "@/lib/types";
import type { DecoContent, PenStroke, Placement } from "./booth/deco";
import { shiftDay } from "./date";
import { buildReceipt } from "./receipt";

// ---------- 종이 ----------
/** 붙이는 판의 가로 ÷ 세로 */
export const BOARD_ASPECT = 0.84;
/** 종이 가로를 1로 봤을 때 위쪽 날짜 칸 · 아래쪽 한 줄 일기 칸의 높이 */
export const HEAD = 0.15;
export const NOTE = 0.17;
export const PAGE_ASPECT = 1 / (HEAD + 1 / BOARD_ASPECT + NOTE);

/** slot = 사진을 넣기 전 빈칸 색 (종이와 구분되는 단색) */
export const PAPERS = {
  white: { label: "화이트", slot: "#F1ECEE" },
  // 직접 만든 배경 그림 (public/backgrounds)
  plaid: { label: "핑크 체크", slot: "#FFFFFF", image: true },
  pinkzebra: { label: "핑크 지브라", slot: "#FFFFFF", image: true },
  leopard: { label: "핑크 레오파드", slot: "#FFFFFF", image: true },
  pinkbubble: { label: "핑크 버블", slot: "#FFFFFF", image: true },
  lavbubble: { label: "라벤더 버블", slot: "#FFFFFF", image: true },
  aurora: { label: "블루 오로라", slot: "#FFFFFF", image: true },
  crystal: { label: "크리스털", slot: "#FFFFFF", image: true },
  pearl: { label: "진주 하트", slot: "#FFFFFF", image: true },
  hibiscus: { label: "히비스커스", slot: "#FFFFFF", image: true },
  glitterpink: { label: "글리터 핑크", slot: "#FFFFFF", image: true },
  glitterblue: { label: "글리터 블루", slot: "#FFFFFF", image: true },
  cubicblack: { label: "블랙 큐빅", slot: "#FFFFFF", image: true },
  zebra: { label: "지브라", slot: "#FFFFFF", image: true },
  mintdot: { label: "민트 도트", slot: "#FFFFFF" },
  grid: { label: "모눈", slot: "#F1ECEE" },
  dot: { label: "그레이 도트", slot: "#FFFFFF" },
  pink: { label: "핑크 깅엄", slot: "#FFFFFF" },
  choco: { label: "초코 줄무늬", slot: "#FFFFFF" },
  pinkdot: { label: "핑크 땡땡이", slot: "#FFFFFF" },
  blackdot: { label: "블랙 땡땡이", slot: "#FFFFFF" },
} satisfies Record<string, { label: string; slot: string; image?: true }>;
export type PaperId = keyof typeof PAPERS;
/** 내 사진을 배경으로 깔면 'photo:<사진 id>' */
export type Paper = PaperId | `photo:${string}`;
export const isPaper = (v: string): v is Paper => v in PAPERS || /^photo:[\w-]{1,40}$/.test(v);
export const paperPhoto = (p: Paper) => (p.startsWith("photo:") ? p.slice(6) : null);
export const slotColor = (p: Paper) => (p in PAPERS ? PAPERS[p as PaperId].slot : "#FFFFFF");
/** 배경이 종이보다 길 때 남길 위치 0(위)~1(아래). 사진은 얼굴 쪽, 그림은 위쪽 장식을 살림 */
export const paperFocus = (p: Paper) => (paperPhoto(p) ? 0.3 : 0);
/** 무늬가 있는 배경이면 날짜 · 일기 칸을 하얀 띠로 받쳐서 글자가 읽히게 */
export const isPlain = (p: Paper) => p === "white" || p === "grid";

// ---------- 사진 틀 ----------
type Win = [x: number, y: number, w: number, h: number]; // 틀 크기의 0~1
/** shape = 창이 네모가 아닐 때 창 안의 모양 (0~1) */
export type Frame = { aspect: number; wins: Win[]; caption?: [x: number, y: number]; shape?: [number, number][] };
/** 틀 그림 (public/frames/{id}.webp, 사진 자리가 투명). _w 가로 · _t 세로 · _s 하나뿐 */
export const FRAMES: Record<string, Frame> = {
  polaroid_w: { aspect: 1.25, wins: [[0.048, 0.0625, 0.904, 0.735]], caption: [0.5, 0.911] },
  polaroid_t: { aspect: 0.82, wins: [[0.0561, 0.048, 0.8878, 0.772]], caption: [0.5, 0.921] },
  black_t: { aspect: 0.7593, wins: [[0.0707, 0.063, 0.8585, 0.7741]], caption: [0.5, 0.928] },
  black_w: { aspect: 1.2048, wins: [[0.062, 0.0747, 0.876, 0.7398]], caption: [0.5, 0.918] },
  stamp_t: { aspect: 0.82, wins: [[0.0902, 0.074, 0.8195, 0.852]] },
  stamp_w: { aspect: 1.25, wins: [[0.074, 0.0925, 0.852, 0.815]] },
  strip_t: { aspect: 0.3373, wins: [[0.0786, 0.0265, 0.8429, 0.2892], [0.0786, 0.3398, 0.8429, 0.2892], [0.0786, 0.653, 0.8429, 0.2892]] },
  heart_s: { aspect: 1.0753, wins: [[0.068, 0.1162, 0.864, 0.8397]], shape: [[0.5,0.239],[0.501,0.227],[0.509,0.194],[0.528,0.146],[0.562,0.092],[0.613,0.044],[0.677,0.011],[0.75,0.0],[0.825,0.015],[0.894,0.054],[0.951,0.115],[0.987,0.19],[1.0,0.274],[0.987,0.36],[0.951,0.445],[0.894,0.526],[0.825,0.602],[0.75,0.675],[0.677,0.744],[0.613,0.81],[0.562,0.871],[0.528,0.923],[0.509,0.964],[0.501,0.991],[0.5,1.0],[0.499,0.991],[0.491,0.964],[0.472,0.923],[0.437,0.871],[0.387,0.81],[0.323,0.744],[0.25,0.675],[0.175,0.602],[0.106,0.526],[0.049,0.445],[0.013,0.36],[0.0,0.274],[0.013,0.19],[0.049,0.115],[0.106,0.054],[0.175,0.015],[0.25,0.0],[0.323,0.011],[0.387,0.044],[0.437,0.092],[0.472,0.146],[0.491,0.194],[0.499,0.227]] },
  cubic_t: { aspect: 0.7692, wins: [[0.065, 0.05, 0.87, 0.9]] },
  cubic_w: { aspect: 1.3, wins: [[0.05, 0.065, 0.9, 0.87]] },
  console_w: { aspect: 1.8333, wins: [[0.253, 0.1611, 0.4939, 0.6111]] },
  web_s: { aspect: 0.9901, wins: [[0.04, 0.1822, 0.92, 0.5149], [0.04, 0.7287, 0.215, 0.1485], [0.275, 0.7287, 0.215, 0.1485], [0.51, 0.7287, 0.215, 0.1485], [0.745, 0.7287, 0.215, 0.1485]] },
  corsage_t: { aspect: 0.7049, wins: [[0.3291, 0.2238, 0.3419, 0.241]], shape: [[1.0,0.5],[0.996,0.565],[0.983,0.629],[0.962,0.691],[0.933,0.75],[0.897,0.804],[0.854,0.854],[0.804,0.897],[0.75,0.933],[0.691,0.962],[0.629,0.983],[0.565,0.996],[0.5,1.0],[0.435,0.996],[0.371,0.983],[0.309,0.962],[0.25,0.933],[0.196,0.897],[0.146,0.854],[0.103,0.804],[0.067,0.75],[0.038,0.691],[0.017,0.629],[0.004,0.565],[0.0,0.5],[0.004,0.435],[0.017,0.371],[0.038,0.309],[0.067,0.25],[0.103,0.196],[0.146,0.146],[0.196,0.103],[0.25,0.067],[0.309,0.038],[0.371,0.017],[0.435,0.004],[0.5,0.0],[0.565,0.004],[0.629,0.017],[0.691,0.038],[0.75,0.067],[0.804,0.103],[0.854,0.146],[0.897,0.196],[0.933,0.25],[0.962,0.309],[0.983,0.371],[0.996,0.435]] },
};
/** 틀 그림 없이 사진만: photo 모서리가 둥근 사진 · print 하얀 테두리 인화. 비율을 마음대로 바꿀 수 있음 */
export type FrameId = string;
export const isFree = (id: FrameId) => id === "photo" || id === "print";
export const FRAME_LABEL: Record<string, string> = {
  photo: "사진", print: "인화 사진", polaroid: "폴라로이드", black: "블랙", stamp: "우표", strip: "세 컷", heart: "진주 하트", cubic: "큐빅 액자", console: "게임기", web: "웹 창", corsage: "코사지",
};
export const frameLabel = (id: FrameId) => FRAME_LABEL[id.split("_")[0]] ?? "사진";
/** 고르는 화면에 보여 줄 순서 */
export const FRAME_TRAY: { label: string; ids: FrameId[] }[] = [
  { label: "깔끔하게", ids: ["photo", "print", "polaroid_t", "polaroid_w", "black_t", "stamp_t", "strip_t"] },
  { label: "꾸민 틀", ids: ["heart_s", "cubic_t", "console_w", "web_s", "corsage_t"] },
];
/** 가로 <-> 세로 짝. 없으면 null */
export function flipped(id: FrameId): FrameId | null {
  const other = id.endsWith("_w") ? id.replace("_w", "_t") : id.replace("_t", "_w");
  return other !== id && other in FRAMES ? other : null;
}
/** 틀의 모양. aspect 는 photo · print 일 때만 쓰는 사진 비율 */
export function frameOf(id: FrameId, aspect = 1): Frame {
  if (id === "photo") return { aspect, wins: [[0, 0, 1, 1]] };
  if (id !== "print") return FRAMES[id] ?? FRAMES.polaroid_t;
  const b = 0.035; // 테두리
  const h = b * 2 + (1 - b * 2) / aspect;
  return { aspect: 1 / h, wins: [[b, b / h, 1 - b * 2, (1 - b * 2) / aspect / h]] };
}
/** 창 하나의 가로 ÷ 세로 */
export const winAspect = (f: Frame, slot: number) => (f.wins[slot][2] / f.wins[slot][3]) * f.aspect;
export const RATIOS: [label: string, aspect: number][] = [["1:1", 1], ["4:5", 0.8], ["3:4", 0.75], ["9:16", 0.5625], ["4:3", 4 / 3], ["16:9", 16 / 9]];

/** 칸에 넣은 사진: x · y 는 보여 줄 위치(0~1), z 는 확대 */
export type Shot = { id: string; x: number; y: number; z: number };
export const shot = (id: string): Shot => ({ id, x: 0.5, y: 0.3, z: 1 }); // 얼굴이 잘리지 않게 살짝 위쪽

// ---------- 붙이는 것 ----------
export const TAPES = { gray: "그레이 도트", red: "빨강 체크", blue: "하늘", beige: "크라프트", pink: "핑크 도트", choco: "초코 도트" } as const;
export type TapeId = keyof typeof TAPES;
export const TAPE_H = 0.2; // 테이프 높이 ÷ 길이

export const TICKETS = {
  movie: { label: "영화", head: "CINEMA", color: "#C9374A", paper: "#FFF7EA" },
  live: { label: "공연", head: "LIVE", color: "#1F1A22", paper: "#FFE3EE" },
  show: { label: "전시", head: "EXHIBITION", color: "#2E6B5E", paper: "#F1F6EF" },
  trip: { label: "여행", head: "BOARDING", color: "#2F62B8", paper: "#EFF5FF" },
  cafe: { label: "카페", head: "CAFE", color: "#7A4B34", paper: "#FBF3E9" },
} as const;
export type TicketStyle = keyof typeof TICKETS;
export const TICKET_ASPECT = 2.5;

export type PhotoItem = { kind: "photo"; frame: FrameId; photos: (Shot | null)[]; aspect: number; caption: string };
export type TapeItem = { kind: "tape"; tape: TapeId };
export type ReceiptItem = { kind: "receipt"; receipt: DayReceipt & { points: number } };
export type TicketItem = { kind: "ticket"; style: TicketStyle; title: string; place: string; seat: string; day: string };
export type DiaryItem = Placement & { id: string } & (DecoContent | PhotoItem | TapeItem | ReceiptItem | TicketItem);
export type DiaryDraft = { paper: Paper; note: string; items: DiaryItem[]; strokes: PenStroke[] };
export const EMPTY_DAY: DiaryDraft = { paper: "white", note: "", items: [], strokes: [] };
export const isBlank = (d: DiaryDraft) => !d.items.length && !d.strokes.length && !d.note.trim() && d.paper === "white";

export const dayReceipt = (r: DayReceipt): ReceiptItem => ({
  kind: "receipt",
  receipt: { ...r, points: buildReceipt({ day: r.day, steps: r.steps, goal: r.goal, meets_today: r.meets, new_friends: r.new_friends, meet_total: 0, device_id: null }).total },
});

/** 영수증 글줄 */
export function receiptRows(r: ReceiptItem["receipt"]): [string, string][] {
  const n = (v: number) => v.toLocaleString("ko-KR");
  return [["걸음", `${n(r.steps)}보`], ["거리", `${((r.steps * 0.72) / 1000).toFixed(2)}km`], ["맞대기", `${r.meets}번`], ["새 친구", `${r.new_friends}명`], ["목표", `${Math.floor((r.steps * 100) / Math.max(1, r.goal))}%`]];
}
export const RECEIPT_ASPECT = 0.6;

/** 저장된 것 읽기. 예전 모양(사진 id 만 있던 것, 없어진 틀)도 열리게 */
export function readItem(raw: unknown): DiaryItem {
  const i = raw as DiaryItem & { photo_id?: string };
  if (i.kind === "tape") return i.tape in TAPES ? i : { ...i, tape: "beige" };
  if (i.kind === "ticket") return i.style in TICKETS ? i : { ...i, style: "movie" };
  if (i.kind !== "photo") return i;
  const frame = isFree(i.frame) || i.frame in FRAMES ? i.frame : "polaroid_t";
  const old = ((i.photos ?? [i.photo_id ?? null]) as (Shot | string | null)[]).map((p) => (typeof p === "string" ? shot(p) : p));
  return { ...i, frame, caption: i.caption ?? "", photos: frameOf(frame, i.aspect).wins.map((_, k) => old[k] ?? null) };
}
/** 이 장에서 쓰는 사진 id 들 */
export const photoIds = (d: Pick<DiaryDraft, "paper" | "items">) => [...new Set([paperPhoto(d.paper), ...d.items.flatMap((i) => (i.kind === "photo" ? i.photos.map((p) => p?.id ?? null) : []))].filter((p): p is string => !!p))];

// ---------- 배치 ----------
export const emptyFrame = (frame: FrameId, at: Placement, id: string, aspect = 1): DiaryItem => ({ id, kind: "photo", frame, photos: frameOf(frame).wins.map(() => null), aspect, caption: "", ...at });

type Slot = [frame: FrameId, x: number, y: number, size: number, rotation?: number, aspect?: number];
type Layout = { label: string; paper: PaperId; frames: Slot[] };
export const LAYOUTS: Record<string, Layout> = {
  one: { label: "한 장", paper: "white", frames: [["photo", 0.5, 0.5, 0.86, 0, 0.8]] },
  two: { label: "두 장", paper: "white", frames: [["photo", 0.5, 0.265, 0.86, 0, 1.9], ["photo", 0.5, 0.735, 0.86, 0, 1.9]] },
  three: { label: "세 장", paper: "white", frames: [["photo", 0.5, 0.33, 0.86, 0, 1.45], ["photo", 0.28, 0.8, 0.42, 0, 1.25], ["photo", 0.72, 0.8, 0.42, 0, 1.25]] },
  four: { label: "네 장", paper: "white", frames: [["photo", 0.28, 0.27, 0.42, 0, 0.9], ["photo", 0.72, 0.27, 0.42, 0, 0.9], ["photo", 0.28, 0.73, 0.42, 0, 0.9], ["photo", 0.72, 0.73, 0.42, 0, 0.9]] },
  polaroids: { label: "폴라로이드", paper: "grid", frames: [["polaroid_t", 0.3, 0.31, 0.44, 355], ["polaroid_t", 0.7, 0.36, 0.44, 4], ["polaroid_w", 0.46, 0.77, 0.52, 358]] },
  princess: { label: "진주와 큐빅", paper: "pinkdot", frames: [["cubic_t", 0.29, 0.33, 0.46, 0], ["heart_s", 0.66, 0.71, 0.6, 5]] },
  play: { label: "게임기", paper: "pinkbubble", frames: [["console_w", 0.5, 0.29, 0.9, 0], ["print", 0.29, 0.76, 0.36, 355, 0.85], ["print", 0.69, 0.75, 0.36, 4, 0.85]] },
  web: { label: "웹 창", paper: "aurora", frames: [["web_s", 0.5, 0.5, 0.88, 0]] },
  corsage: { label: "코사지", paper: "blackdot", frames: [["print", 0.68, 0.33, 0.5, 3, 0.8], ["corsage_t", 0.29, 0.6, 0.48, 356]] },
};
export type LayoutId = keyof typeof LAYOUTS;
export const layoutItems = (id: LayoutId, newId: () => string): DiaryItem[] => LAYOUTS[id].frames.map(([frame, x, y, size, rotation = 0, aspect = 1]) => emptyFrame(frame, { x, y, size, rotation }, newId(), aspect));

const isPhoto = (i: DiaryItem): i is DiaryItem & PhotoItem => i.kind === "photo";
/** 사진들을 앞에서부터 빈칸에 넣고, 남은 사진을 돌려줌 */
export function fillPhotos(items: DiaryItem[], ids: string[]): { items: DiaryItem[]; left: string[] } {
  const left = [...ids];
  return { items: items.map((i) => (isPhoto(i) ? { ...i, photos: i.photos.map((p) => p ?? (left.length ? shot(left.shift()!) : null)) } : i)), left };
}
/** 고른 칸에 사진 넣기 */
export const putPhoto = (items: DiaryItem[], at: { id: string; slot: number }, photoId: string) =>
  items.map((i) => (i.id === at.id && isPhoto(i) ? { ...i, photos: i.photos.map((p, k) => (k === at.slot ? shot(photoId) : p)) } : i));
/** 틀 안에서 누른 자리(0~1)가 몇 번째 칸인지. 칸 밖이면 가장 가까운 칸 */
export function slotAt(f: Frame, x: number, y: number) {
  const far = f.wins.map(([wx, wy, w, h]) => Math.hypot(Math.max(wx - x, 0, x - wx - w), Math.max(wy - y, 0, y - wy - h)));
  return far.indexOf(Math.min(...far));
}

// ---------- 넘기기 ----------
const MAX_LEAVES = 14;
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
/** a 에서 b 로 갈 때 넘어가는 종이에 적힌 날짜들 (떠나는 날부터). 너무 멀면 띄엄띄엄 */
export function leavesBetween(a: string, b: string): string[] {
  const n = daysBetween(a, b);
  const k = Math.min(Math.abs(n), MAX_LEAVES);
  return Array.from({ length: k }, (_, i) => shiftDay(a, Math.round((n * i) / k)));
}
