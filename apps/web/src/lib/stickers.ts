// =============================================================
//  페어리 스티커 (전부 직접 그린 SVG. 외부 이미지 · 캐릭터를 쓰지 않음)
//   모양 × 재질로 조합: 같은 모양을 젤리 · 크롬 · 별빛 재질로 칠함
//   화면은 stickerUrl() 을 <img> 로, 저장 이미지는 같은 주소를 canvas 에 그림 -> 화면과 결과가 똑같음
// =============================================================

type Finish = "pink" | "blue" | "mint" | "chrome" | "holo" | "gold";
const FINISH: Record<Finish, { stops: string[]; line: string; shine: number }> = {
  pink: { stops: ["#FFD6EA", "#FF7DB8", "#FF4FA0"], line: "#D92C7F", shine: 0.85 },
  blue: { stops: ["#DDF1FF", "#8CC8FF", "#5AA2F5"], line: "#3777CC", shine: 0.85 },
  mint: { stops: ["#DFFBF1", "#86E3C6", "#48C2A0"], line: "#268F74", shine: 0.85 },
  chrome: { stops: ["#FFFFFF", "#AEB4C2", "#F4F6FA", "#7C8294"], line: "#565C6E", shine: 0.95 },
  holo: { stops: ["#FFD1EA", "#D9CCFF", "#C8F0FF", "#FFF4C9"], line: "#A98FD6", shine: 0.9 },
  gold: { stops: ["#FFF6C9", "#FFD860", "#F5B53A"], line: "#C48A17", shine: 0.85 },
};

const SHAPES = {
  heart: "M50 86C18 64 8 47 12 31 16 15 38 12 50 30 62 12 84 15 88 31c4 16-6 33-38 55z",
  star: "M50 8l12 27 29 3-22 20 7 29-26-15-26 15 7-29L9 38l29-3z",
  sparkle: "M50 4c4 28 14 40 46 46-32 6-42 18-46 46-4-28-14-40-46-46C36 44 46 32 50 4z",
  flower:
    "M50 34c-10-24 18-32 18-10 22-8 26 20 4 22 16 14-6 34-18 16-4 24-32 14-22-6-22 4-28-22-6-26C14 12 40 6 50 34z",
  ribbon:
    "M50 44C34 18 8 20 10 42c1 20 24 24 38 12L30 88l14-4 6-22 6 22 14 4-18-34c14 12 37 8 38-12C92 20 66 18 50 44z",
  butterfly: "M50 36C40 8 8 8 12 34c2 16 16 20 26 18-16 6-20 30-4 34 10 2 14-12 16-24 2 12 6 26 16 24 16-4 12-28-4-34 10 2 24-2 26-18 4-26-28-26-38 2z",
  crown: "M14 78l-6-46 22 18 20-32 20 32 22-18-6 46z",
  moon: "M62 10a42 42 0 1 0 28 60A36 36 0 0 1 62 10z",
  cloud: "M28 76a20 20 0 0 1-2-40 26 26 0 0 1 48-4 22 22 0 0 1 0 44z",
  note: "M40 18l42-8v50a14 12 0 1 1-10-11V30l-22 4v36a14 12 0 1 1-10-11z",
  key: "M50 6a22 22 0 0 1 7 43v29h14v10H57v6H43V49A22 22 0 0 1 50 6zm0 14a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
  bolt: "M58 6L18 56h26l-8 38 44-54H52z",
} as const;
type Shape = keyof typeof SHAPES;

const SHAPE_LABEL: Record<Shape, string> = {
  heart: "하트", star: "별", sparkle: "반짝이", flower: "꽃", ribbon: "리본", butterfly: "나비",
  crown: "왕관", moon: "달", cloud: "구름", note: "음표", key: "열쇠", bolt: "번개",
};

function shapeSvg(shape: Shape, finish: Finish) {
  const f = FINISH[finish];
  const stops = f.stops.map((c, i) => `<stop offset="${i / (f.stops.length - 1)}" stop-color="${c}"/>`).join("");
  const d = SHAPES[shape];
  // 흰 테두리(스티커 컷) -> 몸통 -> 위쪽 광택
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 116 116" width="232" height="232"><defs><linearGradient id="g" x1="0" y1="0" x2=".7" y2="1">${stops}</linearGradient><clipPath id="c"><path d="${d}"/></clipPath></defs><path d="${d}" fill="#fff" stroke="#fff" stroke-width="13" stroke-linejoin="round"/><path d="${d}" fill="url(#g)" fill-rule="evenodd" stroke="${f.line}" stroke-width="2.6" stroke-linejoin="round"/><g clip-path="url(#c)" fill="#fff"><ellipse cx="34" cy="26" rx="26" ry="11" opacity="${f.shine * 0.6}" transform="rotate(-24 34 26)"/><ellipse cx="66" cy="84" rx="30" ry="7" opacity=".28"/></g><circle cx="27" cy="25" r="4" fill="#fff" opacity="${f.shine}"/></svg>`;
}

function textSvg(text: string, fill: string, line: string) {
  const w = 40 + Array.from(text).length * 34;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 80" width="${w * 2}" height="160"><text x="50%" y="56" text-anchor="middle" font-family="'Bagel Fat One','Pretendard Variable',Pretendard,'Apple SD Gothic Neo',sans-serif" font-weight="900" font-size="46" fill="${fill}" stroke="#fff" stroke-width="12" stroke-linejoin="round" paint-order="stroke">${text}</text><text x="50%" y="56" text-anchor="middle" font-family="'Bagel Fat One','Pretendard Variable',Pretendard,'Apple SD Gothic Neo',sans-serif" font-weight="900" font-size="46" fill="${fill}" stroke="${line}" stroke-width="1.5">${text}</text></svg>`;
}

export type Sticker = { id: string; label: string };
type Def = Sticker & { svg: () => string };

const shapes = (finish: Finish, list: Shape[]): Def[] =>
  list.map((s) => ({ id: `${s}-${finish}`, label: `${SHAPE_LABEL[s]} 스티커`, svg: () => shapeSvg(s, finish) }));
const words = (list: [string, string, string][]): Def[] =>
  list.map(([t, fill, line], i) => ({ id: `word-${i}`, label: `"${t}" 글자 스티커`, svg: () => textSvg(t, fill, line) }));

const GROUPS = {
  jelly: {
    label: "젤리",
    items: [...shapes("pink", ["heart", "ribbon", "flower", "star", "butterfly", "cloud"]), ...shapes("blue", ["heart", "star", "cloud", "note"]), ...shapes("mint", ["flower", "heart"])],
  },
  chrome: { label: "크롬", items: shapes("chrome", ["heart", "star", "sparkle", "butterfly", "key", "bolt", "crown", "ribbon"]) },
  starlight: { label: "별빛", items: [...shapes("holo", ["heart", "sparkle", "butterfly", "moon", "ribbon", "star"]), ...shapes("gold", ["crown", "star", "moon", "sparkle"])] },
  words: {
    label: "글자",
    items: words([
      ["우리 팸", "#FF4FA0", "#B3135F"],
      ["최고", "#6E5BB8", "#4A3F78"],
      ["또 보자", "#5AA2F5", "#2F63AE"],
      ["갓생", "#F5A623", "#A66A06"],
      ["LOVE", "#FF7DB8", "#C42672"],
      ["BFF", "#48C2A0", "#1F7D64"],
    ]),
  },
} satisfies Record<string, { label: string; items: Def[] }>;

export const STICKER_GROUPS: { id: string; label: string; items: Sticker[] }[] = Object.entries(GROUPS).map(([id, g]) => ({ id, label: g.label, items: g.items }));

const ALL = new Map<string, Def>(Object.values(GROUPS).flatMap((g) => (g.items as Def[]).map((d) => [d.id, d] as const)));
const cache = new Map<string, string>();

export const isSticker = (id: string) => ALL.has(id);
export const stickerLabel = (id: string) => ALL.get(id)?.label ?? "스티커";

/** 스티커 그림 주소 (data:). 모르는 id 는 반짝이로 */
export function stickerUrl(id: string) {
  const hit = cache.get(id);
  if (hit) return hit;
  const url = `data:image/svg+xml,${encodeURIComponent((ALL.get(id) ?? ALL.get("sparkle-holo")!).svg())}`;
  cache.set(id, url);
  return url;
}
