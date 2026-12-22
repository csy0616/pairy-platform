// 다이어리 한 장의 내용: 사진 틀 · 테이프 · 종이 · 레이아웃 (그리기는 lib/diary-draw.ts)

import type { DecoContent, PenStroke, Placement } from "./booth/deco";

export const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** 종이의 가로 ÷ 세로 */
export const DIARY_ASPECT = 0.72;

type Win = [x: number, y: number, w: number, h: number]; // 틀 크기의 0~1
type Frame = { aspect: number; wins: Win[]; caption?: [x: number, y: number] };
/** 틀 그림 (public/frames/{id}.webp, 사진 자리가 투명). _w 가로 · _t 세로 */
export const FRAMES = {
  polaroid_w: { aspect: 1.25, wins: [[0.048, 0.0625, 0.904, 0.735]], caption: [0.5, 0.911] },
  polaroid_t: { aspect: 0.82, wins: [[0.0561, 0.048, 0.8878, 0.772]], caption: [0.5, 0.921] },
  black_t: { aspect: 0.7593, wins: [[0.0707, 0.063, 0.8585, 0.7741]], caption: [0.5, 0.928] },
  black_w: { aspect: 1.2048, wins: [[0.062, 0.0747, 0.876, 0.7398]], caption: [0.5, 0.918] },
  stamp_t: { aspect: 0.82, wins: [[0.0902, 0.074, 0.8195, 0.852]] },
  stamp_w: { aspect: 1.25, wins: [[0.074, 0.0925, 0.852, 0.815]] },
  strip_t: { aspect: 0.3373, wins: [[0.0786, 0.0265, 0.8429, 0.2892], [0.0786, 0.3398, 0.8429, 0.2892], [0.0786, 0.653, 0.8429, 0.2892]] },
  choco_w: { aspect: 1.3369, wins: [[0.101, 0.1337, 0.798, 0.7326]] },
  choco_t: { aspect: 0.748, wins: [[0.1337, 0.101, 0.7326, 0.798]] },
  pearl_w: { aspect: 1.25, wins: [[0.052, 0.155, 0.896, 0.78]] },
  pearl_t: { aspect: 0.75, wins: [[0.0667, 0.1192, 0.8667, 0.8308]] },
  gingham_t: { aspect: 0.7593, wins: [[0.1463, 0.1037, 0.7073, 0.6852]] },
  cam_s: { aspect: 1.55, wins: [[0.0935, 0.24, 0.5548, 0.61]] },
  pass_w: { aspect: 2.0667, wins: [[0.6387, 0.08, 0.3226, 0.84]], caption: [0.4435, 0.5467] },
  album_t: { aspect: 0.6667, wins: [[0.045, 0.1317, 0.91, 0.4667], [0.045, 0.6183, 0.445, 0.2867], [0.51, 0.6183, 0.445, 0.2867]] },
} satisfies Record<string, Frame>;
/** print = 틀 없이 얇은 흰 테두리로 인화한 사진. 네컷처럼 자르면 안 되는 사진용 */
export type FrameId = keyof typeof FRAMES | "print";
export const FRAME_LABEL: Record<string, string> = {
  polaroid: "폴라로이드", black: "블랙", stamp: "우표", choco: "초콜릿 액자", pearl: "진주 리본", gingham: "깅엄 리본", cam: "페어리 캠", pass: "베프 패스", strip: "세 컷", album: "앨범 화면", print: "인화 사진",
};
export const frameLabel = (id: FrameId) => FRAME_LABEL[id.split("_")[0]];
/** 고르는 화면에 보여 줄 순서 */
export const FRAME_TRAY: (keyof typeof FRAMES)[] = ["polaroid_w", "polaroid_t", "black_t", "stamp_t", "choco_w", "pearl_w", "gingham_t", "cam_s", "pass_w", "strip_t", "album_t"];
/** 가로 <-> 세로 짝. 없으면 null */
export function flipped(id: FrameId): FrameId | null {
  const other = id.endsWith("_w") ? id.replace("_w", "_t") : id.replace("_t", "_w");
  return other !== id && other in FRAMES ? (other as FrameId) : null;
}
/** 틀의 모양. aspect 는 print 일 때만 쓰는 사진 비율 */
export function frameOf(id: FrameId, aspect = 1): Frame {
  if (id !== "print") return FRAMES[id];
  const b = 0.035; // 테두리
  const h = b * 2 + (1 - b * 2) / aspect;
  return { aspect: 1 / h, wins: [[b, b / h, 1 - b * 2, (1 - b * 2) / aspect / h]] };
}

export const TAPES = { gray: "그레이 도트", red: "빨강 체크", blue: "하늘", beige: "크라프트", pink: "핑크 도트", choco: "초코 도트" } as const;
export type TapeId = keyof typeof TAPES;
export const TAPE_H = 0.2; // 테이프 높이 ÷ 길이

/** slot = 사진을 넣기 전 빈칸 색 (종이와 구분되는 단색) */
export const PAPERS = {
  white: { label: "화이트", slot: "#EFE7DB" },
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
  grid: { label: "모눈", slot: "#EFE7DB" },
  dot: { label: "그레이 도트", slot: "#FFFFFF" },
  pink: { label: "핑크 깅엄", slot: "#FFFFFF" },
  choco: { label: "초코 줄무늬", slot: "#FFFFFF" },
} satisfies Record<string, { label: string; slot: string; image?: true }>;
export type PaperId = keyof typeof PAPERS;
/** 내 사진을 배경으로 깔면 'photo:<사진 id>' */
export type Paper = PaperId | `photo:${string}`;
export const isPaper = (v: string): v is Paper => v in PAPERS || /^photo:[\w-]{1,40}$/.test(v);
export const paperPhoto = (p: Paper) => (p.startsWith("photo:") ? p.slice(6) : null);
export const slotColor = (p: Paper) => (p in PAPERS ? PAPERS[p as PaperId].slot : "#FFFFFF");
/** 배경이 종이보다 길 때 남길 위치 0(위)~1(아래). 사진은 얼굴 쪽, 그림은 위쪽 장식을 살림 */
export const paperFocus = (p: Paper) => (paperPhoto(p) ? 0.3 : 0);

export type PhotoItem = { kind: "photo"; frame: FrameId; photos: (string | null)[]; aspect: number; caption: string };
export type TapeItem = { kind: "tape"; tape: TapeId };
export type DiaryItem = Placement & { id: string } & (DecoContent | PhotoItem | TapeItem);
export type DiaryDraft = { paper: Paper; items: DiaryItem[]; strokes: PenStroke[] };

/** 'YYYY-MM' 이 맞는지 */
export const isMonth = (v: string | null): v is string => !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

// 처음 만든 틀로 저장한 것도 열리게
const OLD_FRAME: Record<string, FrameId> = { polaroid: "polaroid_w", black: "black_t", stamp: "stamp_t", digicam: "cam_s" };
const OLD_TAPE: Record<string, TapeId> = { pinkdot: "pink", chocodot: "choco", check: "red", lace: "pink" };
export function readItem(raw: unknown): DiaryItem {
  const i = raw as DiaryItem & { photo_id?: string };
  if (i.kind === "tape") return i.tape in TAPES ? i : { ...i, tape: OLD_TAPE[i.tape as string] ?? "beige" };
  if (i.kind === "photo" && i.photos) return i.frame === "print" || i.frame in FRAMES ? i : { ...i, frame: "polaroid_w" };
  if (i.kind !== "photo") return i;
  return { ...i, frame: OLD_FRAME[i.frame as string] ?? "print", photos: [i.photo_id ?? null], caption: i.caption ?? "" };
}

// ---------- 레이아웃: 빈 틀을 미리 놓아 둔 것 ----------
type Slot = [frame: keyof typeof FRAMES, x: number, y: number, size: number, rotation: number];
type Bit = [kind: "tape" | "sticker", id: string, x: number, y: number, size: number, rotation: number];
type Layout = { label: string; paper: PaperId; frames: Slot[]; bits: Bit[] };
export const LAYOUTS: Record<string, Layout> = {
  cam: {
    label: "페어리 캠", paper: "grid",
    frames: [["polaroid_w", 0.7, 0.76, 0.46, 4], ["polaroid_t", 0.34, 0.66, 0.42, 354], ["cam_s", 0.54, 0.22, 0.76, 357]],
    bits: [["tape", "blue", 0.32, 0.475, 0.2, 350], ["sticker", "chromebutterfly", 0.8, 0.51, 0.2, 14]],
  },
  mono: {
    label: "블랙과 우표", paper: "dot",
    frames: [["stamp_w", 0.63, 0.2, 0.54, 3], ["stamp_t", 0.72, 0.79, 0.36, 5], ["black_w", 0.44, 0.51, 0.62, 356]],
    bits: [["tape", "gray", 0.22, 0.335, 0.2, 318], ["sticker", "lockheart", 0.3, 0.83, 0.2, 350]],
  },
  choco: {
    label: "초콜릿 액자", paper: "choco",
    frames: [["choco_t", 0.37, 0.31, 0.5, 355], ["choco_w", 0.57, 0.76, 0.66, 3]],
    bits: [["sticker", "chromecherry", 0.81, 0.36, 0.22, 10]],
  },
  ribbon: {
    label: "리본 두 개", paper: "pink",
    frames: [["gingham_t", 0.66, 0.31, 0.5, 4], ["pearl_w", 0.45, 0.76, 0.7, 356]],
    bits: [["sticker", "chromeheart", 0.22, 0.36, 0.2, 348]],
  },
  bestie: {
    label: "베프 패스", paper: "lavbubble",
    frames: [["polaroid_t", 0.33, 0.6, 0.42, 355], ["polaroid_t", 0.71, 0.71, 0.42, 5], ["pass_w", 0.53, 0.2, 0.84, 357]],
    bits: [["tape", "pink", 0.33, 0.415, 0.18, 352], ["sticker", "chainheart", 0.24, 0.89, 0.2, 344]],
  },
  album: {
    label: "앨범 화면", paper: "aurora",
    frames: [["album_t", 0.52, 0.5, 0.72, 2]],
    bits: [["tape", "red", 0.79, 0.125, 0.2, 38], ["sticker", "hologlowstar", 0.86, 0.88, 0.18, 10]],
  },
  strip: {
    label: "세 컷과 사진들", paper: "mintdot",
    frames: [["strip_t", 0.29, 0.5, 0.36, 357], ["stamp_t", 0.71, 0.29, 0.42, 4], ["polaroid_t", 0.7, 0.72, 0.42, 355]],
    bits: [["tape", "choco", 0.28, 0.12, 0.2, 5], ["sticker", "chromeflower", 0.89, 0.51, 0.16, 12]],
  },
};
export type LayoutId = keyof typeof LAYOUTS;

export const emptyFrame = (frame: FrameId, at: Placement, id: string): DiaryItem => ({ id, kind: "photo", frame, photos: frameOf(frame).wins.map(() => null), aspect: 1, caption: "", ...at });

export function layoutItems(id: LayoutId, newId: () => string): DiaryItem[] {
  const l = LAYOUTS[id];
  return [
    ...l.frames.map(([frame, x, y, size, rotation]) => emptyFrame(frame, { x, y, size, rotation }, newId())),
    ...l.bits.map(([kind, name, x, y, size, rotation]): DiaryItem => (kind === "tape" ? { id: newId(), kind, tape: name as TapeId, x, y, size, rotation } : { id: newId(), kind, sticker: name, x, y, size, rotation })),
  ];
}

const isPhoto = (i: DiaryItem): i is DiaryItem & PhotoItem => i.kind === "photo";
/** 빈칸 하나에 사진 넣기. at 을 안 주면 앞에서부터 첫 빈칸. 빈칸이 없으면 null */
export function putPhoto(items: DiaryItem[], photoId: string, at?: { id: string; slot: number }): { items: DiaryItem[]; id: string; slot: number } | null {
  const hit = at ?? items.filter(isPhoto).flatMap((i) => (i.photos.includes(null) ? [{ id: i.id, slot: i.photos.indexOf(null) }] : []))[0];
  if (!hit) return null;
  return { ...hit, items: items.map((i) => (i.id === hit.id && isPhoto(i) ? { ...i, photos: i.photos.map((p, k) => (k === hit.slot ? photoId : p)) } : i)) };
}
/** 이 틀에서 다음에 채울 칸: 비어 있는 첫 칸, 다 찼으면 지금 칸 그대로 */
export const nextSlot = (item: PhotoItem, now = 0) => {
  const i = item.photos.indexOf(null);
  return i < 0 ? Math.min(now, item.photos.length - 1) : i;
};
