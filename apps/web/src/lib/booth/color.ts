// 글씨 · 펜 · 낙서의 색. 색 하나("#RRGGBB")이거나 여러 색을 이은 것("mix:#RRGGBB,#RRGGBB,…")
//   글씨는 한 글자마다 다음 색으로, 펜은 그은 자리를 따라 색이 이어짐

export const MIX_MAX = 8;
const HEX = /^#[0-9a-f]{6}$/i;
export const mix = (colors: string[]) => `mix:${colors.slice(0, MIX_MAX).join(",")}`;
/** 쓰인 색들. 읽을 수 없는 값은 검정 하나 */
export function colorsOf(c: string): string[] {
  const list = (c.startsWith("mix:") ? c.slice(4).split(",") : [c]).filter((x) => HEX.test(x)).slice(0, MIX_MAX);
  return list.length ? list : ["#1F1A22"];
}
export const isMix = (c: string) => colorsOf(c).length > 1;

export const MIXES = [
  { label: "무지개", color: mix(["#FF3B5C", "#FF8A1F", "#FFC400", "#2CC46B", "#1FA2FF", "#5B5BFF", "#C44BFF"]) },
  { label: "파스텔 무지개", color: mix(["#FF9DB5", "#FFC08A", "#F7D75A", "#8FDCA8", "#8CCBFF", "#B7A6FF"]) },
  { label: "딸기 소다", color: mix(["#FF4FA0", "#FF9AC6", "#A66BFF", "#38A8FF"]) },
] as const;

/** 글자마다 색 하나씩. 띄어쓰기는 세지 않고, 줄이 바뀌어도 이어짐 */
export function letterColors(text: string, color: string): string[][] {
  const colors = colorsOf(color);
  let i = 0;
  return text.split("\n").map((l) => letters(l).map((ch) => colors[(ch.trim() ? i++ : i) % colors.length]));
}
/** 이모지처럼 여러 코드가 한 글자인 것도 한 글자로 */
export const letters = (line: string): string[] => (typeof Intl !== "undefined" && "Segmenter" in Intl ? Array.from(new Intl.Segmenter("ko").segment(line), (s) => s.segment) : Array.from(line));

/** 팔레트에서 누른 자리의 색. x 는 색(0~1), y 는 위가 흰색 · 가운데가 진한 색 · 아래가 검정 */
export function padColor(x: number, y: number) {
  const h = (Math.min(1, Math.max(0, x)) * 360) % 360;
  const l = 1 - Math.min(1, Math.max(0, y));
  const a = Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255);
  };
  return `#${[f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}
/** 눈에 보이는 밝기 (0~1) */
export const brightness = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
