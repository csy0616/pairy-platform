// 사진 필터 (색감). 프리쿠라 기계처럼 피부를 밝게, 눈 · 머리는 또렷하게

type Tone = { label: string; map: (r: number, g: number, b: number) => [number, number, number] };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 가운데 밝기를 올림 (k > 0) */
const lift = (v: number, k: number) => 255 * Math.pow(v / 255, 1 / (1 + k));
/** 어두운 곳은 더 어둡게, 밝은 곳은 더 밝게 */
const curve = (v: number, k: number) => {
  const t = v / 255;
  return 255 * mix(t, t * t * (3 - 2 * t), k);
};
const luma = (r: number, g: number, b: number) => r * 0.3 + g * 0.59 + b * 0.11;

export const TONES = {
  none: { label: "원본", map: (r, g, b) => [r, g, b] },
  puri: {
    label: "프리쿠라",
    map: (r, g, b) => {
      const f = (v: number) => curve(lift(v, 0.42), 0.55);
      const y = luma(r, g, b);
      // 피부처럼 붉은 색은 노란기를 빼서 하얗게
      const skin = Math.max(0, Math.min(1, (r - b) / 90)) * Math.min(1, y / 110);
      return [f(r) + 4, f(mix(g, y + 8, 0.12)) + 1, f(mix(b, r * 0.94, 0.42 * skin)) + 7];
    },
  },
  soft: { label: "뽀샤시", map: (r, g, b) => [mix(lift(r, 0.5), 255, 0.06) + 3, mix(lift(g, 0.45), 255, 0.06), mix(lift(b, 0.5), 255, 0.07) + 3] },
  cool: { label: "쿨 화이트", map: (r, g, b) => { const y = luma(r, g, b); return [mix(lift(r, 0.35), y, 0.18) - 4, mix(lift(g, 0.35), y, 0.12) + 2, mix(lift(b, 0.42), y, 0.05) + 14]; } },
  pop: { label: "선명", map: (r, g, b) => { const y = luma(r, g, b); return [curve(mix(y, r, 1.28), 0.7), curve(mix(y, g, 1.24), 0.7), curve(mix(y, b, 1.28), 0.7)]; } },
  film: { label: "Y2K 디카", map: (r, g, b) => [mix(curve(r, 0.5), 60, 0.1) + 8, mix(curve(g, 0.45), 58, 0.1) + 4, mix(curve(b, 0.3), 90, 0.16)] },
  mono: { label: "흑백", map: (r, g, b) => { const y = curve(lift(luma(r, g, b), 0.2), 0.6); return [y, y, y]; } },
} satisfies Record<string, Tone>;
export type ToneId = keyof typeof TONES;
export const TONE_IDS = Object.keys(TONES) as ToneId[];

export function applyTone(c: HTMLCanvasElement, id: ToneId) {
  if (id === "none") return;
  const g = c.getContext("2d")!;
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const { map } = TONES[id];
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const [r, gg, b] = map(d[i], d[i + 1], d[i + 2]);
    d[i] = r;
    d[i + 1] = gg;
    d[i + 2] = b;
  }
  g.putImageData(img, 0, 0);
}
