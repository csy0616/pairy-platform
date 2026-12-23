"use client";

// 쿨톤 · 웜톤과 콘셉트에 맞춘 추천: 메이크업 · 블러셔 · 렌즈 · 사진 필터를 한 번에

import { prepareFaces } from "./beauty";
import { EYES, dist, type Pt } from "./face-geo";
import { MAKEUP_OFF, type Makeup } from "./makeup";
import { TONES, type ToneId } from "./tone";

export type Base = "cool" | "warm";
export const BASE_LABEL: Record<Base, string> = { cool: "쿨톤", warm: "웜톤" };

type Colors = Pick<Makeup, "tone" | "cheek" | "iris"> & { filter: ToneId };
type Concept = { label: string; look: Partial<Makeup> } & Record<Base, Colors>;
export const CONCEPTS = {
  clear: {
    label: "청순",
    look: { contour: 1, nose: 1, high: 2, shadow: 1, liner: 1, under: 1, spike: 1, lens: 2, brow: 1, flush: 2, plump: 2 },
    cool: { tone: 0, cheek: 1, iris: 1, filter: "coollight" },
    warm: { tone: 5, cheek: 5, iris: 4, filter: "warmlight" },
  },
  lovely: {
    label: "러블리",
    look: { contour: 1, nose: 1, high: 2, shadow: 2, liner: 2, under: 2, spike: 2, lens: 2, brow: 1, flush: 3, plump: 3, curl: 1, tail: 1 },
    cool: { tone: 0, cheek: 2, iris: 6, filter: "coollight" },
    warm: { tone: 1, cheek: 4, iris: 0, filter: "warmlight" },
  },
  chic: {
    label: "시크",
    look: { contour: 3, nose: 3, high: 2, shadow: 3, liner: 3, spike: 2, lens: 2, brow: 2, flush: 1, plump: 2, curl: 3, mole: 1 },
    cool: { tone: 4, cheek: 8, iris: 1, filter: "cooldeep" },
    warm: { tone: 2, cheek: 10, iris: 3, filter: "warmdeep" },
  },
  teen: {
    label: "하이틴",
    look: { contour: 1, nose: 1, high: 3, shadow: 2, liner: 2, spike: 3, lens: 3, brow: 1, flush: 3, plump: 3, curl: 1 },
    cool: { tone: 0, cheek: 3, iris: 7, filter: "coollight" },
    warm: { tone: 1, cheek: 6, iris: 2, filter: "peach" },
  },
  dreamy: {
    label: "몽환",
    look: { contour: 1, nose: 2, high: 3, shadow: 3, liner: 1, under: 2, spike: 2, lens: 4, brow: 1, flush: 2, plump: 2, curl: 1 },
    cool: { tone: 4, cheek: 7, iris: 10, filter: "milk" },
    warm: { tone: 5, cheek: 11, iris: 6, filter: "dusk" },
  },
  gyaru: {
    label: "갸루",
    look: { contour: 3, nose: 3, high: 3, shadow: 3, liner: 3, under: 3, spike: 4, lens: 4, brow: 2, flush: 3, plump: 3, curl: 2, tail: 1 },
    cool: { tone: 0, cheek: 3, iris: 6, filter: "cooldeep" },
    warm: { tone: 2, cheek: 4, iris: 4, filter: "warmdeep" },
  },
} satisfies Record<string, Concept>;
export type ConceptId = keyof typeof CONCEPTS;
export const CONCEPT_IDS = Object.keys(CONCEPTS) as ConceptId[];

export function recommend(base: Base, id: ConceptId): { makeup: Makeup; filter: ToneId } {
  const { filter, ...colors } = CONCEPTS[id][base];
  return { makeup: { ...MAKEUP_OFF, ...CONCEPTS[id].look, ...colors }, filter };
}

/** 톤마다 어울리는 필터 */
export const FILTERS_FOR: Record<Base, ToneId[]> = {
  cool: ["coollight", "cooldeep", "cool", "baby", "milk", "puri"],
  warm: ["warmlight", "warmdeep", "peach", "dusk", "soft", "film"],
};

// ---------- 피부 톤 읽기 ----------
type Rgb = [number, number, number];
/** 피부색의 색상 각도(Lab). 작을수록 붉고 클수록 노람 */
export function skinHue([r, g, b]: Rgb) {
  const f = (v: number) => {
    const t = v / 255;
    return t > 0.04045 ? ((t + 0.055) / 1.055) ** 2.4 : t / 12.92;
  };
  const [x, y, z] = [f(r), f(g), f(b)];
  const h = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const [X, Y, Z] = [h((x * 0.4124 + y * 0.3576 + z * 0.1805) / 0.9505), h(x * 0.2126 + y * 0.7152 + z * 0.0722), h((x * 0.0193 + y * 0.1192 + z * 0.9505) / 1.089)];
  return (Math.atan2(200 * (Y - Z), 500 * (X - Y)) * 180) / Math.PI;
}
const LINE = 52; // 이보다 노라면 웜톤

/** 얼굴 점을 아는 사진에서. 흰자를 하얀색 기준으로 삼아 조명 색을 조금 덜어 냄 */
export function baseOf(img: ImageData, p: Pt[]): Base | null {
  const face = dist(p[234], p[454]);
  if (face < 60) return null;
  const at = (c: Pt, r: number): Rgb | null => {
    const s: Rgb = [0, 0, 0];
    let n = 0;
    for (let y = Math.round(c.y - r); y <= c.y + r; y++)
      for (let x = Math.round(c.x - r); x <= c.x + r; x++) {
        if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
        const o = (y * img.width + x) * 4;
        for (let k = 0; k < 3; k++) s[k] += img.data[o + k];
        n++;
      }
    return n ? (s.map((v) => v / n) as Rgb) : null;
  };
  const cheeks = [50, 280, 101, 330, 118, 347, 205, 425].map((i) => at(p[i], face * 0.018)).filter((v): v is Rgb => !!v);
  if (cheeks.length < 4) return null;
  const middle = (k: number) => cheeks.map((c) => c[k]).sort((a, b) => a - b)[Math.floor(cheeks.length / 2)];
  let skin: Rgb = [middle(0), middle(1), middle(2)];
  if (p.length > 477) {
    const whites = EYES.flatMap((e) => {
      const c = p[e.iris[0]];
      const r = e.iris.slice(1).reduce((n, i) => n + dist(p[i], c), 0) / 4;
      return [e.outer, e.inner].map((i) => {
        const d = dist(p[i], c) || 1;
        const t = (r + (d - r) * 0.4) / d;
        return at({ x: c.x + (p[i].x - c.x) * t, y: c.y + (p[i].y - c.y) * t }, Math.max(1, r * 0.12));
      });
    }).filter((v): v is Rgb => !!v && (v[0] + v[1] + v[2]) / 3 > 90 && Math.max(...v) - Math.min(...v) < 62);
    if (whites.length) {
      const w = [0, 1, 2].map((k) => whites.reduce((n, v) => n + v[k], 0) / whites.length);
      const mean = (w[0] + w[1] + w[2]) / 3;
      skin = skin.map((v, k) => v * (1 + (Math.min(1.25, Math.max(0.8, mean / w[k])) - 1) * 0.6)) as Rgb;
    }
  }
  return skinHue(skin) > LINE ? "warm" : "cool";
}
/** 지금 카메라 화면에서 톤 찾기. 얼굴이 없거나 모델을 못 받았으면 null */
export async function findBase(c: HTMLCanvasElement): Promise<Base | null> {
  const lm = await prepareFaces();
  const f = lm?.detect(c).faceLandmarks[0];
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!f || !g) return null;
  return baseOf(g.getImageData(0, 0, c.width, c.height), f.map((q) => ({ x: q.x * c.width, y: q.y * c.height })));
}

// ---------- 이 기기에만 저장 ----------
const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const set = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* 저장이 안 되면 이번만 */
  }
};
export const loadFilter = (): ToneId => {
  const v = get("pairy-filter") ?? "";
  return v in TONES ? (v as ToneId) : "none";
};
export const saveFilter = (v: ToneId) => set("pairy-filter", v);
export const loadBase = (): Base | null => {
  const v = get("pairy-base");
  return v === "cool" || v === "warm" ? v : null;
};
export const saveBase = (v: Base) => set("pairy-base", v);
