// 사진 필터 (색감). 프리쿠라 기계처럼 피부를 밝게, 눈 · 머리는 또렷하게

/** bloom: 밝은 곳이 번지는 정도 (0~1) */
type Tone = { label: string; bloom?: number; map: (r: number, g: number, b: number) => [number, number, number] };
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
  soft: { label: "뽀샤시", bloom: 0.3, map: (r, g, b) => [mix(lift(r, 0.5), 255, 0.06) + 3, mix(lift(g, 0.45), 255, 0.06), mix(lift(b, 0.5), 255, 0.07) + 3] },
  milk: { label: "밀키", bloom: 0.42, map: (r, g, b) => { const y = luma(r, g, b); return [mix(lift(mix(r, y, 0.16), 0.5), 250, 0.08), mix(lift(mix(g, y, 0.12), 0.48), 246, 0.08), mix(lift(mix(b, y, 0.1), 0.52), 248, 0.09)]; } },
  peach: { label: "복숭아", bloom: 0.24, map: (r, g, b) => [mix(lift(r, 0.42), 255, 0.05) + 6, lift(g, 0.32) - 1, lift(b, 0.34) + 3] },
  flash: { label: "플래시", bloom: 0.16, map: (r, g, b) => { const f = (v: number) => curve(lift(v, 0.62), 0.85); return [f(r) + 2, f(g) + 1, f(b) + 5]; } },
  baby: { label: "베이비 블루", bloom: 0.3, map: (r, g, b) => { const y = luma(r, g, b); return [mix(lift(mix(r, y, 0.22), 0.36), 236, 0.06) - 6, mix(lift(mix(g, y, 0.12), 0.4), 246, 0.06) + 1, mix(lift(b, 0.5), 255, 0.08) + 10]; } },
  dusk: { label: "노을", bloom: 0.26, map: (r, g, b) => [curve(lift(r, 0.34), 0.35) + 10, curve(lift(g, 0.18), 0.35), mix(curve(lift(b, 0.16), 0.3), 150, 0.08)] },
  cool: { label: "쿨 화이트", map: (r, g, b) => { const y = luma(r, g, b); return [mix(lift(r, 0.35), y, 0.18) - 4, mix(lift(g, 0.35), y, 0.12) + 2, mix(lift(b, 0.42), y, 0.05) + 14]; } },
  pop: { label: "선명", map: (r, g, b) => { const y = luma(r, g, b); return [curve(mix(y, r, 1.28), 0.7), curve(mix(y, g, 1.24), 0.7), curve(mix(y, b, 1.28), 0.7)]; } },
  film: { label: "Y2K 디카", map: (r, g, b) => [mix(curve(r, 0.5), 60, 0.1) + 8, mix(curve(g, 0.45), 58, 0.1) + 4, mix(curve(b, 0.3), 90, 0.16)] },
  coollight: { label: "쿨 라이트", bloom: 0.2, map: (r, g, b) => { const y = luma(r, g, b); return [mix(lift(mix(r, y, 0.08), 0.36), 255, 0.03) + 2, mix(lift(mix(g, y, 0.1), 0.34), 255, 0.02) - 1, mix(lift(b, 0.46), 255, 0.05) + 9]; } },
  cooldeep: { label: "쿨 딥", map: (r, g, b) => { const y = luma(r, g, b); return [curve(mix(y, r, 1.06), 0.5) + 1, curve(mix(y, g, 1), 0.5) - 1, curve(lift(mix(y, b, 0.94), 0.12), 0.42) + 11]; } },
  warmlight: { label: "웜 라이트", bloom: 0.2, map: (r, g, b) => [mix(lift(r, 0.36), 255, 0.04) + 5, mix(lift(g, 0.29), 250, 0.03) - 1, mix(lift(b, 0.31), 240, 0.04) - 1] },
  warmdeep: { label: "웜 딥", map: (r, g, b) => { const y = luma(r, g, b); return [curve(mix(y, r, 1.05), 0.42) + 9, curve(mix(y, g, 1.02), 0.42) + 2, mix(curve(mix(y, b, 0.92), 0.34), 70, 0.08) - 4]; } },
  mono: { label: "흑백", map: (r, g, b) => { const y = curve(lift(luma(r, g, b), 0.2), 0.6); return [y, y, y]; } },
} satisfies Record<string, Tone>;
export type ToneId = keyof typeof TONES;
export const TONE_IDS = Object.keys(TONES) as ToneId[];

export function applyTone(c: HTMLCanvasElement, id: ToneId) {
  if (id === "none") return;
  const g = c.getContext("2d")!;
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const { map, bloom = 0 } = TONES[id] as Tone;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const [r, gg, b] = map(d[i], d[i + 1], d[i + 2]);
    d[i] = r;
    d[i + 1] = gg;
    d[i + 2] = b;
  }
  g.putImageData(img, 0, 0);
  if (!bloom) return;
  // 아주 작게 줄였다가 늘린 그림을 밝게 겹침 (흐림 필터가 없는 브라우저에서도 같게)
  const s = document.createElement("canvas");
  s.width = Math.max(4, Math.round(c.width / 22));
  s.height = Math.max(4, Math.round(c.height / 22));
  const m = document.createElement("canvas");
  m.width = s.width * 5;
  m.height = s.height * 5;
  const q = s.getContext("2d");
  const n = m.getContext("2d");
  if (!q || !n) return;
  n.imageSmoothingQuality = q.imageSmoothingQuality = "high";
  n.drawImage(c, 0, 0, m.width, m.height);
  q.drawImage(m, 0, 0, s.width, s.height);
  n.clearRect(0, 0, m.width, m.height);
  n.drawImage(s, 0, 0, m.width, m.height);
  g.save();
  g.imageSmoothingQuality = "high";
  g.globalCompositeOperation = "screen";
  g.globalAlpha = bloom;
  g.drawImage(m, 0, 0, c.width, c.height);
  g.restore();
}
