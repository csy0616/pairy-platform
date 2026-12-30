// =============================================================
//  스티커 (그림 파일: public/stickers/{id}.webp, 우리가 직접 만든 이미지)
//   그림을 더할 때: 배경이 투명한 webp 를 폴더에 넣고 아래 목록에 한 줄 추가
//   화면 <img> 와 저장용 canvas 가 같은 파일을 써서 보이는 그대로 저장됨
// =============================================================

export type Sticker = { id: string; label: string };

const list = (o: Record<string, string>): Sticker[] => Object.entries(o).map(([id, label]) => ({ id, label: `${label} 스티커` }));

/** dark = 하얀 그림이라 고르는 칸을 어둡게, wide = 옆으로 긴 그림이라 칸을 넓게 */
export type StickerTheme = { id: string; label: string; cover: string; dark?: boolean; wide?: boolean; items: Sticker[] };
export const STICKER_GROUPS: StickerTheme[] = [
  {
    id: "scrap",
    label: "종이 조각",
    cover: "tornlined",
    dark: true,
    items: list({
      tornlined: "찢은 줄 노트", torngrid: "찢은 모눈 종이", tornpink: "찢은 핑크 종이", tornblue: "찢은 하늘 노트", tornkraft: "찢은 크라프트지", starscrap: "별 무늬 종이", notepad: "핑크 메모지", keeplabel: "보관 라벨", doily: "도일리", openletter: "열린 편지봉투",
      burst: "뾰족 말풍선", bowtape: "리본 띠", filmstrip: "필름", postmark: "소인",
    }),
  },
  {
    id: "stationery",
    label: "클립 · 단추",
    cover: "clippink",
    items: list({
      clipsilver: "은색 클립", clippink: "핑크 클립", bulldog: "집게", pushpin: "압정", buttonpink: "핑크 단추", buttonyellow: "꽃 단추", pressedflower: "누른 꽃", heartcake: "딸기 하트 케이크", cassette: "카세트테이프", vinyl: "핑크 LP",
    }),
  },
  {
    id: "ribbon",
    label: "리본 · 레이스",
    cover: "satinbow",
    items: list({
      velvetbow: "벨벳 리본", dotbow: "도트 리본", minirosette: "미니 로제트", satinbow: "새틴 리본", pearlbow: "진주 리본", laceribbon: "레이스 리본", laceribbonpin: "레이스 리본 핀", ginghamheart: "깅엄 하트", sweetdream: "Sweet Dream 하트", angelpillow: "Angel 하트",
      lovelyday: "Lovely Day 배지", corset: "리본 끈", corsetlong: "긴 리본 끈", iloveyou: "I love you 리본",
    }),
  },
  {
    id: "keyring",
    label: "키링 · 참",
    cover: "angelbunny",
    items: list({
      starcharm: "크롬 별 참", crystaldrop: "크리스털 드롭", angelbunny: "천사 토끼 키링", ginghambunny: "깅엄 리본 토끼 키링", pearlbunny: "진주 토끼 키링", wingkeyring: "날개 하트 키링", wingpendant: "날개 하트 펜던트", locket: "하트 로켓",
      jellycharm: "젤리 하트 참", beadstrap: "비즈 스트랩", jellystrap: "젤리 비즈 스트랩", starstrap: "별 비즈 스트랩", beadcross: "비즈 십자가", crossnecklace: "십자가 목걸이",
      wingpin: "날개 옷핀", charmpin: "참 옷핀", berrypin: "딸기 옷핀",
    }),
  },
  {
    id: "retro",
    label: "Y2K 소품",
    cover: "pinkflip",
    items: list({
      clawclip: "집게 핀", snapclip: "똑딱 핀", lipgloss: "립글로스", keyheart: "하트 키캡", pinkflip: "핑크 폴더폰", charmflip: "하트 폴더폰", flipphone: "플립폰", pinkdigicam: "핑크 디카", silverdigicam: "실버 디카", pinkheadphones: "핑크 헤드폰", headphones: "헤드폰",
      dialphone: "다이얼 전화기", retrophone: "레트로 전화기", handmirror: "손거울", velvetmirror: "벨벳 리본 손거울", rosemirror: "장미 손거울", sweetticket: "추억 티켓",
    }),
  },
  {
    id: "say",
    label: "말풍선",
    cover: "saycoffee",
    dark: true,
    wide: true,
    items: list({
      saylucky: "오늘도 럭키", saybest: "기분최고", sayrather: "오히려 좋아", sayanyway: "그래도 어떡해 해야지", sayself: "나 자신 짱 잘되게 해주세요", saylove: "이따만큼 좋아해", sayhappy: "행복가득", saymylove: "내 최애",
      sayluckyvicky: "lucky-vicky", saycoffee: "모닝커피", saytired: "왕 피곤", sayhealing: "오늘의 힐링", saymemory: "추억 쌓기", saywalk: "뚜벅뚜벅뚜벅", saymypick: "MY PICK", saygogreen: "초록 가보자고",
      saygopeach: "살구 가보자고", saygopink: "핑크 가보자고", saysweetdreams: "달콤한 꿈 꿔", sayloveyaa: "love yaa", sayzzz: "ZZZ", saycutie: "cutie", saycopypaste: "Copy Paste", sayvolume: "VOLUME",
      saymusic: "음표 별 하트", tripleheart: "하얀 하트 셋", swirl: "소용돌이",
    }),
  },
  {
    id: "heart",
    label: "하트 · 자물쇠",
    cover: "pinklock",
    items: list({
      pinklock: "핑크 자물쇠", dotlock: "도트 리본 자물쇠", scrolllock: "넝쿨 자물쇠", lockheart: "크롬 자물쇠", waxseal: "장미 실링", pearlheart: "진주 하트", pearlheartsilver: "실버 진주 하트", glossheart: "반들 하트",
      quiltheart: "퀼팅 하트", noteheart: "음표 하트", chromeheart: "크롬 하트", wingheart: "날개 하트", spikeheart: "큐빅 가시 하트", chainheart: "체인 하트", arrowhearts: "화살 하트", tribalheart: "트라이벌 하트",
      jellyheart: "글리터 하트", cubicvine: "큐빅 덩굴", fabricstars: "솜 별", cubicheart: "큐빅 하트", cubicnote: "큐빅 음표", earphones: "이어폰", cubicheartpink: "핑크 큐빅 하트", pixelheart: "픽셀 하트", pixelheartblue: "민트 픽셀 하트",
    }),
  },
  {
    id: "jelly",
    label: "젤리",
    cover: "jellyribbon",
    items: list({
      jellyribbon: "젤리 리본",
      jellycherry: "젤리 체리",
      jellycrown: "왕관 하트",
      holostar: "홀로 별",
      angelwings: "천사 날개",
      fairybutterfly: "요정 나비",
      jellybutterfly: "젤리 나비",
      jellyflower: "젤리 꽃",
      keywand: "열쇠 지팡이",
      jellycross: "젤리 십자가",
      jellyswirl: "큐빅 물결",
      holofolder: "홀로 폴더",
    }),
  },
  {
    id: "chrome",
    label: "크롬",
    cover: "chromebutterfly",
    items: list({
      chromestar: "크롬 별",
      chromeribbon: "크롬 리본",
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
    id: "glitter",
    label: "글리터",
    cover: "hibiscus",
    items: list({
leolips: "레오파드 입술", hibiscus: "히비스커스", popsparkle: "톡톡 반짝이",
kiss: "키스 마크", hibiscuswhite: "하얀 히비스커스", cubicstar: "큐빅 별",
    }),
  },
  {
    id: "light",
    label: "빛 · 네온",
    cover: "neonstar",
    dark: true,
    items: list({
      lightcluster: "반짝 빛 모음", lightflare: "반짝 빛", glowheart: "빛나는 하트", glowheartpair: "빛나는 하트 둘", glowheartpeach: "복숭아 하트", neonstar: "네온 별", hologlowstar: "빛나는 별", glowstar: "하얀 별", glowsparkle: "반짝이",
    }),
  },
];

const LABELS = new Map(STICKER_GROUPS.flatMap((g) => g.items.map((s) => [s.id, s.label] as const)));

const DARK = new Set(STICKER_GROUPS.flatMap((g) => (g.dark ? g.items.map((s) => s.id) : [])));
export const darkSticker = (id: string) => DARK.has(id);

export const isSticker = (id: string) => LABELS.has(id);
export const stickerLabel = (id: string) => LABELS.get(id) ?? "스티커";
/** 모르는 id 는 홀로 별로 */
export const stickerUrl = (id: string) => `/stickers/${isSticker(id) ? id : "holostar"}.webp`;

/** 처음 붙일 때 크기 (판 너비 기준). 말풍선은 글자가 읽히게 크게 */
export const stickerSize = (id: string) => (id.startsWith("say") ? 0.36 : (SIZE[id] ?? 0.24));
const SIZE: Record<string, number> = {
  tornlined: 0.6, torngrid: 0.5, tornpink: 0.42, tornblue: 0.5, tornkraft: 0.55, starscrap: 0.4, notepad: 0.44, keeplabel: 0.5, doily: 0.48, openletter: 0.6, burst: 0.46, bowtape: 0.62, filmstrip: 0.66, postmark: 0.36,
  clipsilver: 0.085, clippink: 0.085, bulldog: 0.15, pushpin: 0.13, buttonpink: 0.11, buttonyellow: 0.12, pressedflower: 0.36, heartcake: 0.32, cassette: 0.38, vinyl: 0.34,
};

// 최근에 쓴 스티커 (이 기기에만)
const RECENT = "pairy-recent-stickers";
export function recentStickers(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(RECENT) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string" && isSticker(id)) : [];
  } catch {
    return [];
  }
}
export function rememberSticker(id: string) {
  try {
    localStorage.setItem(RECENT, JSON.stringify([id, ...recentStickers().filter((s) => s !== id)].slice(0, 15)));
  } catch {
    // 저장이 막힌 브라우저에서는 최근 목록만 비어 있음
  }
}
