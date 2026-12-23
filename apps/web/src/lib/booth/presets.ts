// 꾸밈 세트 (골라서 쓰는 것): 사진 배경 + 앞 프레임 + 바깥 테두리. 원하면 낙서와 스티커까지

import { newId, type Deco, type DecoContent, type DecoItem, type Placement } from "./deco";
import { DOODLE_ON_FACE, type DoodleId, type FaceDoodle } from "./doodles";
import type { Face } from "./faces";
import type { FrontColor, FrontId } from "./front";
import type { InkId } from "./ink";
import { stripLayout, type LayoutId } from "./layout";
import type { PatternId } from "./patterns";

type Preset = {
  label: string;
  scene: PatternId;
  front: FrontId;
  frontColor: FrontColor;
  frame: PatternId;
  ink: InkId;
  colors: string[];
  face: FaceDoodle[];
  stickers: string[];
  doodles: DoodleId[];
};
export const PRESETS = {
  kira: {
    label: "키라키라", scene: "softpink", front: "heartlace", frontColor: "white", frame: "softpink", ink: "neon", colors: ["#FF3F78"], face: ["cat"],
    stickers: ["lightcluster", "glowheart", "lightflare", "glowheartpair", "glowheartpeach"], doodles: ["heart", "hearts", "ribbon"],
  },
  neon: {
    label: "네온 나이트", scene: "starnight", front: "neon", frontColor: "lavender", frame: "starnight", ink: "neon", colors: ["#FF4FA0", "#38C8FF", "#A66BFF", "#FFB800"], face: ["bunny", "cat", "crown"],
    stickers: ["neonstar", "lightflare", "hologlowstar", "glowsparkle"], doodles: ["heart", "bolt", "star", "hearts"],
  },
  gal: {
    label: "갸루 프리", scene: "glitterblue", front: "none", frontColor: "white", frame: "white", ink: "cubic", colors: ["#19C4D2", "#FF4FA0"], face: [],
    stickers: ["pixelheart", "leolips", "hibiscus", "pixelheartblue", "kiss", "cubicheartpink"], doodles: ["heart", "hearts", "sparkle"],
  },
  gyaru: {
    label: "레오파드", scene: "leopard", front: "flowerlace", frontColor: "black", frame: "leopard", ink: "neon", colors: ["#FF2E8F", "#E0227F"], face: ["crown", "cat"],
    stickers: ["jellyribbon", "quiltheart", "flipphone", "lightcluster", "jellycherry", "spikeheart"], doodles: ["heart", "ribbon", "hearts"],
  },
  fairy: {
    label: "페어리", scene: "lavbubble", front: "flowerlace", frontColor: "white", frame: "lavbubble", ink: "neon", colors: ["#9A7BE0", "#5AA2F5", "#E56FB8"], face: ["halo", "bunny"],
    stickers: ["fairybutterfly", "lightcluster", "jellycrown", "angelwings", "glowheartpair", "holostar"], doodles: ["flower", "sparkle", "hearts"],
  },
  chrome: {
    label: "크롬", scene: "zebra", front: "pearl", frontColor: "white", frame: "black", ink: "neon", colors: ["#FF4FA0", "#1F1A22"], face: ["cat", "crown"],
    stickers: ["chromestar", "wingheart", "lightflare", "lockheart", "chromebutterfly", "chromeribbon"], doodles: ["star", "bolt", "spiral"],
  },
} satisfies Record<string, Preset>;
export type PresetId = keyof typeof PRESETS;
export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

/** 얼굴에 맞춘 낙서 자리 (판 크기의 0~1). cell = 칸 번호 */
export function onFace(d: FaceDoodle, f: Face, layout: LayoutId, cell: number): Placement {
  const l = stripLayout(layout);
  const c = l.cells[cell];
  const spec = DOODLE_ON_FACE[d];
  const size = (f.w * c.w * spec.scale) / l.width;
  const a = (f.roll * Math.PI) / 180;
  const up = spec.up * size * l.width;
  const [x, y] = spec.at === "top" ? [f.topX, f.topY] : [f.x, f.y];
  return { x: (c.x + x * c.w + Math.sin(a) * up) / l.width, y: (c.y + y * c.h - Math.cos(a) * up) / l.height, size, rotation: f.roll };
}

/** round 가 다르면 다른 배치. faces 는 칸마다 찾은 얼굴 */
export function presetDeco(id: PresetId, layout: LayoutId, faces: Face[][], round = 0): Deco {
  const p: Preset = PRESETS[id];
  const l = stripLayout(layout);
  const pick = <T,>(a: T[], i: number) => a[(i + round) % a.length];
  const items: DecoItem[] = [];
  const add = (it: Placement & DecoContent) => items.push({ ...it, id: newId() });
  l.cells.forEach((c, i) => {
    const w = c.w / l.width;
    const a = c.w / c.h;
    const flip = (i + round) % 2 === 1;
    const side = (x: number) => (flip ? 1 - x : x);
    const tilt = flip ? -1 : 1;
    const mine = faces[i] ?? [];
    const place = (x: number, y: number, s: number, rotation: number) => ({ x: (c.x + x * c.w) / l.width, y: (c.y + y * c.h) / l.height, size: w * s, rotation });
    /** 얼굴과 겹치면 놓지 않음 */
    const free = (x: number, y: number, s: number) => mine.every((f) => Math.hypot((x - f.x) / (f.w * 0.72 + s * 0.4), (y - f.y) / (f.w * a * 0.95 + s * a * 0.4)) > 1);
    const put = (x: number, y: number, s: number, rot: number, content: DecoContent) => free(side(x), y, s) && add({ ...place(side(x), y, s, rot * tilt), ...content });

    // 뒤쪽: 하얀 빛 낙서
    put(0.17, 0.27, 0.17, -8, { kind: "doodle", doodle: "sparkle", color: "#FFFFFF", ink: "light" });
    put(0.87, 0.27, 0.16, 14, { kind: "doodle", doodle: pick(["spiral", "ribbon"] as DoodleId[], i), color: "#FFFFFF", ink: "light" });
    put(0.09, 0.66, 0.14, -14, { kind: "doodle", doodle: pick(["ribbon", "sparkle"] as DoodleId[], i), color: "#FFFFFF", ink: "light" });
    // 스티커 · 반짝이
    put(0.12, 0.47, 0.17, -10, { kind: "sticker", sticker: pick(p.stickers, i * 2) });
    put(0.89, 0.62, 0.2, 10, { kind: "sticker", sticker: pick(p.stickers, i * 2 + 1) });
    put(0.86, 0.42, 0.13, 0, { kind: "sticker", sticker: pick(p.stickers, i * 2 + 2) });
    put(0.24, 0.55, 0.11, -12, { kind: "doodle", doodle: pick(p.doodles, i), color: pick(p.colors, i), ink: p.ink });
    // 머리 위 네온
    if (p.face.length) mine.forEach((f, k) => {
      const d = pick(p.face, i + k);
      add({ ...onFace(d, f, layout, i), kind: "doodle", doodle: d, color: pick(p.colors, i + k), ink: p.ink });
    });
    add({ ...place(side(0.8), 0.86, 0.2, 0), kind: "sticker", sticker: "lightflare" });
  });
  return { items, strokes: [] };
}
