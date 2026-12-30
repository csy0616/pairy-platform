// 사진 필터 (색감). 폰 사진 편집처럼 밝기 · 그림자 · 따뜻함 같은 값(-100 ~ 100)을 적어 두면 한 번에 계산함

type Rgb = [number, number, number];
/** 색마다 따로: 색상(도) · 채도(-100 ~ 100) */
type Hue = { hue?: number; sat?: number };
export type Recipe = {
  exposure?: number;
  /** 휘도: 어두운 곳을 살리고 밝은 곳은 눌러 줌 */
  glow?: number;
  highlight?: number;
  shadow?: number;
  contrast?: number;
  bright?: number;
  /** 블랙포인트: 낮출수록 검은색이 옅어짐 */
  black?: number;
  /** 채도 */
  sat?: number;
  /** 색 선명도: 흐린 색 위주로 진하게 */
  vivid?: number;
  /** 온도: + 따뜻하게, - 차갑게 */
  warm?: number;
  /** 색조: + 분홍, - 초록 */
  tint?: number;
  /** 흑백을 얼마나 섞을지 */
  gray?: number;
  /** 선명도 · 명료도 */
  sharp?: number;
  clear?: number;
  orange?: Hue;
  yellow?: Hue;
  green?: Hue;
  blue?: Hue;
};
/** bloom: 밝은 곳이 번지는 정도 (0~1) */
type Tone = { label: string; bloom?: number; map?: (r: number, g: number, b: number) => Rgb; mix?: Recipe };

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 가운데 밝기를 올림 (k > 0) */
const lift = (v: number, k: number) => 255 * Math.pow(v / 255, 1 / (1 + k));

export const TONES = {
  none: { label: "원본" },
  soft: { label: "뽀샤시", bloom: 0.3, map: (r, g, b) => [mix(lift(r, 0.5), 255, 0.06) + 3, mix(lift(g, 0.45), 255, 0.06), mix(lift(b, 0.5), 255, 0.07) + 3] },
  clear: { label: "말간", mix: { bright: 14, contrast: 8, vivid: 16, green: { sat: -10 } } },
  peach: { label: "복숭아", mix: { exposure: 32, contrast: -25, highlight: -30, shadow: 60, warm: 15, orange: { hue: -6, sat: 20 }, yellow: { sat: 40 } } },
  honey: { label: "허니", mix: { exposure: 10, glow: 20, highlight: 37, shadow: 45, bright: 30, warm: 15, tint: 12 } },
  window: { label: "창가", mix: { highlight: 25, shadow: 15, contrast: -35, bright: 55, vivid: 18 } },
  soda: { label: "소다", mix: { bright: 34, glow: 100, highlight: -40, shadow: 40, black: -20, sat: 40, vivid: -10, warm: -12, tint: 8, sharp: 6, clear: 10 } },
  splash: { label: "물놀이", mix: { highlight: 30, shadow: 18, contrast: -35, bright: 55, sat: 90, vivid: 18 } },
  cooldeep: { label: "쿨 딥", mix: { warm: -30, highlight: -10, shadow: 10, blue: { sat: 10 } } },
  denim: { label: "블루진", mix: { bright: 40, contrast: 40, warm: -50, sat: 50, highlight: 25, shadow: -50, sharp: 100 } },
  pop: { label: "선명", mix: { exposure: 11, glow: 14, contrast: 20, sat: 14, vivid: 10, sharp: 34 } },
  pencil: { label: "연필", mix: { gray: 60, glow: -20, highlight: -40, contrast: 50, sat: -35, vivid: 15 } },
  mono: { label: "흑백", mix: { gray: 100, bright: 14, shadow: 10, highlight: 15, contrast: 55, sharp: 12 } },
} satisfies Record<string, Tone>;
export type ToneId = keyof typeof TONES;
export const TONE_IDS = Object.keys(TONES) as ToneId[];

/** 예전 필터로 저장한 것은 가장 비슷한 새 필터로 */
const OLD: Record<string, ToneId> = { puri: "clear", milk: "soft", flash: "window", baby: "cooldeep", dusk: "honey", cool: "cooldeep", film: "peach", coollight: "soda", warmlight: "honey", warmdeep: "peach" };
export const toneOf = (v: unknown): ToneId => (typeof v !== "string" ? "none" : v in TONES ? (v as ToneId) : (OLD[v] ?? "none"));

const clamp1 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 밝기에 관한 값을 모두 합친 곡선 하나 (0~255 -> 0~1) */
export function curveOf(m: Recipe) {
  const k = (v = 0) => v / 100;
  const out = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    let t = i / 255;
    const ex = Math.pow(2, k(m.exposure) * 0.9);
    t = (t * ex) / (1 + t * (ex - 1)); // 밝혀도 하얗게 날아가지 않게
    const glow = k(m.glow);
    t = clamp1(t + glow * (0.95 * t * (1 - t) ** 2 - 0.18 * t ** 3 * (1 - t)));
    t = clamp1(t + k(m.shadow) * (m.shadow! > 0 ? 1.5 : 0.95) * t * (1 - t) ** 3);
    t = clamp1(t + k(m.highlight) * 0.95 * t ** 3 * (1 - t));
    t = clamp1(t ** (1 / (1 + k(m.bright) * 0.62)));
    t = clamp1(t + k(m.contrast) * 1.05 * t * (1 - t) * (2 * t - 1));
    const b = k(m.black) * 0.16;
    out[i] = clamp1(b > 0 ? (t - b) / (1 - b) : t * (1 + b * 0.6) - b * 0.6);
  }
  return out;
}

/** 색상환에서 가까운 정도 (0~1) */
const near = (h: number, at: number, wide: number) => {
  const d = Math.abs(((h - at + 540) % 360) - 180);
  return d >= wide ? 0 : 1 - (d / wide) ** 2;
};
const BANDS = [["orange", 28, 26], ["yellow", 56, 24], ["green", 125, 56], ["blue", 218, 48]] as const;

/** 값으로 적은 필터 -> 점 하나를 바꾸는 함수. 0~255 */
export function mapOf(m: Recipe): (r: number, g: number, b: number) => Rgb {
  const curve = curveOf(m);
  const k = (v = 0) => v / 100;
  const warm = k(m.warm);
  const tint = k(m.tint);
  const sat = k(m.sat) * 0.75;
  const vivid = k(m.vivid) * 0.8;
  const gray = 1 - k(m.gray);
  const bands = BANDS.filter(([id]) => m[id]);
  return (r0, g0, b0) => {
    // 차갑게 할 때 얼굴까지 파래지지 않게, 붉은 기가 있는 곳은 절반만
    const w = warm < 0 && r0 > b0 ? warm * (1 - 0.6 * Math.min(1, (r0 - b0) / 50)) : warm;
    let r = curve[r0] * (1 + w * (w > 0 ? 0.2 : 0.3));
    let g = curve[g0] * (1 + w * (w > 0 ? 0.03 : 0.13) - tint * 0.08);
    let b = curve[b0] * (1 - w * (w > 0 ? 0.42 : 0.22)) + (w < 0 ? -w * 0.03 : 0);
    r *= 1 + tint * 0.03;
    const hi = Math.max(r, g, b);
    const lo = Math.min(r, g, b);
    const c = hi - lo;
    const now = hi ? c / hi : 0;
    const h = !c ? 0 : (hi === r ? ((g - b) / c) * 60 + 360 : hi === g ? ((b - r) / c) * 60 + 120 : ((r - g) / c) * 60 + 240) % 360;
    const y = r * 0.3 + g * 0.59 + b * 0.11;
    // 진하게 하는 필터도 얼굴은 덜 진해지게 (귤처럼 되지 않게)
    const skin = near(h, 22, 34) * Math.min(1, now * 4);
    const more = sat + vivid * (1 - now);
    let s = 1 + (more > 0 ? more * (1 - 0.72 * skin) : more);
    for (const [id, at, wide] of bands) {
      const by = near(h, at, wide);
      if (!by) continue;
      s += k(m[id]!.sat) * by * 0.7;
      const turn = ((m[id]!.hue ?? 0) / 60) * by * c;
      g += turn; // 주황 근처에서는 초록이 줄면 붉은 쪽으로
    }
    s *= gray;
    r = y + (r - y) * s;
    g = y + (g - y) * s;
    b = y + (b - y) * s;
    return [r * 255, g * 255, b * 255];
  };
}

const made = new Map<ToneId, (r: number, g: number, b: number) => Rgb>();
const mapper = (id: ToneId) => {
  const t = TONES[id] as Tone;
  if (!made.has(id)) made.set(id, t.map ?? mapOf(t.mix ?? {}));
  return made.get(id)!;
};

/** 둘레보다 밝거나 어두운 만큼 더. near 는 가까운 점과, 넓은 near 는 명료도 */
function crisp(d: Uint8ClampedArray, w: number, h: number, amount: number, step: number) {
  const y = new Float32Array(w * h);
  for (let i = 0, p = 0; i < y.length; i++, p += 4) y[i] = d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11;
  for (let j = step; j < h - step; j++)
    for (let i = step; i < w - step; i++) {
      const at = j * w + i;
      const around = (y[at - step] + y[at + step] + y[at - w * step] + y[at + w * step]) / 4;
      const e = Math.max(-26, Math.min(26, (y[at] - around) * amount));
      const p = at * 4;
      d[p] += e;
      d[p + 1] += e;
      d[p + 2] += e;
    }
}

export function applyTone(c: HTMLCanvasElement, id: ToneId) {
  if (id === "none") return;
  const g = c.getContext("2d")!;
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const { bloom = 0, mix: m } = TONES[id] as Tone;
  const map = mapper(id);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const [r, gg, b] = map(d[i], d[i + 1], d[i + 2]);
    d[i] = r;
    d[i + 1] = gg;
    d[i + 2] = b;
  }
  // 사진이 커도 작아도 같은 굵기로 보이게
  const unit = Math.max(1, Math.round(c.width / 900));
  if (m?.sharp) crisp(d, c.width, c.height, m.sharp * 0.009, unit);
  if (m?.clear) crisp(d, c.width, c.height, m.clear * 0.012, unit * 7);
  g.putImageData(img, 0, 0);
  if (!bloom) return;
  // 아주 작게 줄였다가 늘린 그림을 밝게 겹침 (흐림 필터가 없는 브라우저에서도 같게)
  const s = document.createElement("canvas");
  s.width = Math.max(4, Math.round(c.width / 22));
  s.height = Math.max(4, Math.round(c.height / 22));
  const mid = document.createElement("canvas");
  mid.width = s.width * 5;
  mid.height = s.height * 5;
  const q = s.getContext("2d");
  const n = mid.getContext("2d");
  if (!q || !n) return;
  n.imageSmoothingQuality = q.imageSmoothingQuality = "high";
  n.drawImage(c, 0, 0, mid.width, mid.height);
  q.drawImage(mid, 0, 0, s.width, s.height);
  n.clearRect(0, 0, mid.width, mid.height);
  n.drawImage(s, 0, 0, mid.width, mid.height);
  g.save();
  g.imageSmoothingQuality = "high";
  g.globalCompositeOperation = "screen";
  g.globalAlpha = bloom;
  g.drawImage(mid, 0, 0, c.width, c.height);
  g.restore();
}
