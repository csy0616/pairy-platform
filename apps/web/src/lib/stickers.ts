// =============================================================
//  스티커 (그림 파일: public/stickers/{id}.webp, 우리가 직접 만든 이미지)
//   그림을 더할 때: 배경이 투명한 webp 를 폴더에 넣고 아래 목록에 한 줄 추가
//   화면 <img> 와 저장용 canvas 가 같은 파일을 써서 보이는 그대로 저장됨
// =============================================================

export type Sticker = { id: string; label: string };

const list = (o: Record<string, string>): Sticker[] => Object.entries(o).map(([id, label]) => ({ id, label: `${label} 스티커` }));

export const STICKER_GROUPS: { id: string; label: string; items: Sticker[] }[] = [
  {
    id: "jelly",
    label: "젤리",
    items: list({
      jellyribbon: "젤리 리본",
      quiltheart: "퀼팅 하트",
      jellycherry: "젤리 체리",
      jellycrown: "왕관 하트",
      holostar: "홀로 별",
      angelwings: "천사 날개",
      fairybutterfly: "요정 나비",
      jellybutterfly: "젤리 나비",
      jellyflower: "젤리 꽃",
      noteheart: "음표 하트",
      keywand: "열쇠 지팡이",
      jellycross: "젤리 십자가",
      jellyswirl: "큐빅 물결",
      holofolder: "홀로 폴더",
    }),
  },
  {
    id: "chrome",
    label: "크롬",
    items: list({
      flipphone: "플립폰",
      chromestar: "크롬 별",
      chromeheart: "크롬 하트",
      chromeribbon: "크롬 리본",
      wingheart: "날개 하트",
      spikeheart: "큐빅 하트",
      lockheart: "자물쇠 하트",
      chainheart: "체인 하트",
      arrowhearts: "화살 하트",
      tribalheart: "트라이벌 하트",
      headphones: "헤드폰",
      gyaru: "GYARU",
      crownwings: "왕관 날개",
      wingnote: "날개 음표",
      chromebutterfly: "크롬 나비",
      chainbutterfly: "체인 나비",
      chromecherry: "크롬 체리",
      chromeflower: "크롬 꽃",
      crystalvine: "크리스털 덩굴",
    }),
  },
  {
    id: "light",
    label: "반짝 빛",
    items: list({ lightcluster: "반짝 빛 모음", lightflare: "반짝 빛", glowheart: "빛나는 하트", glowheartpair: "빛나는 하트 둘", glowheartpeach: "복숭아 하트" }),
  },
  {
    id: "glitter",
    label: "글리터",
    items: list({
      pixelheart: "픽셀 하트", leolips: "레오파드 입술", hibiscus: "히비스커스", cubicheart: "큐빅 하트", popsparkle: "톡톡 반짝이",
      pixelheartblue: "민트 픽셀 하트", kiss: "키스 마크", hibiscuswhite: "하얀 히비스커스", cubicheartpink: "핑크 큐빅 하트", cubicstar: "큐빅 별",
    }),
  },
  { id: "neon", label: "네온", items: list({ neonstar: "네온 별", hologlowstar: "빛나는 별", glowstar: "하얀 별", glowsparkle: "반짝이" }) },
];

const LABELS = new Map(STICKER_GROUPS.flatMap((g) => g.items.map((s) => [s.id, s.label] as const)));

export const isSticker = (id: string) => LABELS.has(id);
export const stickerLabel = (id: string) => LABELS.get(id) ?? "스티커";
/** 모르는 id 는 홀로 별로 */
export const stickerUrl = (id: string) => `/stickers/${isSticker(id) ? id : "holostar"}.webp`;
