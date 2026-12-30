// 일기 · 꾸미기 글씨체 목록. 모두 앱에 넣어도 되는 무료 글꼴(OFL, Yellowtail 만 Apache 2.0)
//   한글 글꼴 하나가 조각 100개쯤이라, 화면에 나오는 글씨체의 CSS 만 그때 받음

export type FontLang = "ko" | "en" | "ja";
export const FONT_LANGS: Record<FontLang, { label: string; sample: string }> = {
  ko: { label: "한글", sample: "오늘도 좋은 하루" },
  en: { label: "English", sample: "Best Friends" },
  ja: { label: "日本語", sample: "ずっと仲良し" },
};
type FontInfo = { label: string; css: string; weight: number; /** 같은 크기로 보이게 맞춘 값 (일기에서 씀) */ scale: number; lang: FontLang; load?: () => Promise<unknown> };

/** id 는 저장된 글에 남으므로 바꾸거나 지우지 않음 (20자까지) */
export const DECO_FONTS = {
  pen: { label: "손글씨", css: `"Nanum Pen Script", "Yomogi", "Gaegu", "Pretendard Variable", cursive`, weight: 400, scale: 1, lang: "ko", load: () => Promise.all([import("@fontsource/nanum-pen-script/400.css"), import("@fontsource/yomogi/400.css")]) },
  cute: { label: "꼬물", css: `"Gaegu", "Nanum Pen Script", "Pretendard Variable", cursive`, weight: 700, scale: 1, lang: "ko", load: () => import("@fontsource/gaegu/700.css") },
  round: { label: "통통", css: `"Bagel Fat One", "Mochiy Pop One", "Pretendard Variable", Pretendard, sans-serif`, weight: 400, scale: 1, lang: "ko", load: () => Promise.all([import("@fontsource/bagel-fat-one/400.css"), import("@fontsource/mochiy-pop-one/400.css")]) },
  soft: { label: "동글", css: `"Gowun Dodum", "Pretendard Variable", Pretendard, sans-serif`, weight: 400, scale: 1, lang: "ko", load: () => import("@fontsource/gowun-dodum/400.css") },
  melody: { label: "멜로디", css: `"Hi Melody", "Gaegu", "Yomogi", cursive`, weight: 400, scale: 1.1, lang: "ko", load: () => import("@fontsource/hi-melody/400.css") },
  gamja: { label: "감자꽃", css: `"Gamja Flower", "Gaegu", "Yomogi", cursive`, weight: 400, scale: 1.05, lang: "ko", load: () => import("@fontsource/gamja-flower/400.css") },
  story: { label: "동화책", css: `"Poor Story", "Gowun Dodum", "Pretendard Variable", sans-serif`, weight: 400, scale: 1, lang: "ko", load: () => import("@fontsource/poor-story/400.css") },
  dongle: { label: "동그리", css: `"Dongle", "Gowun Dodum", "Pretendard Variable", sans-serif`, weight: 400, scale: 1.5, lang: "ko", load: () => import("@fontsource/dongle/400.css") },
  batang: { label: "바탕", css: `"Gowun Batang", "Noto Serif KR", serif`, weight: 700, scale: 0.88, lang: "ko", load: () => import("@fontsource/gowun-batang/700.css") },
  bold: { label: "프리텐다드 굵게", css: `"Pretendard Variable", Pretendard, sans-serif`, weight: 800, scale: 1, lang: "ko" },
  clean: { label: "프리텐다드", css: `"Pretendard Variable", Pretendard, sans-serif`, weight: 500, scale: 0.86, lang: "ko" },
  memo: { label: "귀여운폰트", css: `"Cute Font", "Gaegu", "Pretendard Variable", sans-serif`, weight: 400, scale: 1.3, lang: "ko", load: () => import("@fontsource/cute-font/400.css") },
  brush: { label: "나눔붓", css: `"Nanum Brush Script", "Nanum Pen Script", "Yomogi", cursive`, weight: 400, scale: 1.25, lang: "ko", load: () => import("@fontsource/nanum-brush-script/400.css") },
  neat: { label: "스타일리시", css: `"Stylish", "Gowun Dodum", "Pretendard Variable", sans-serif`, weight: 400, scale: 1, lang: "ko", load: () => import("@fontsource/stylish/400.css") },
  rough: { label: "동해독도", css: `"East Sea Dokdo", "Nanum Brush Script", "Nanum Pen Script", cursive`, weight: 400, scale: 1.3, lang: "ko", load: () => import("@fontsource/east-sea-dokdo/400.css") },
  novel: { label: "나눔명조", css: `"Nanum Myeongjo", "Gowun Batang", serif`, weight: 400, scale: 0.86, lang: "ko", load: () => import("@fontsource/nanum-myeongjo/400.css") },
  petal: { label: "디필레이아", css: `"Diphylleia", "Gowun Batang", serif`, weight: 400, scale: 0.86, lang: "ko", load: () => import("@fontsource/diphylleia/400.css") },
  pixel: { label: "갈무리", css: `"Galmuri11", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.86, lang: "ko" },
  // 사진 꾸미기에서 온 것. 영어 · 일본어 글씨체에 없는 한글은 프리텐다드로, 한자가 없는 둘은 닮은 글씨체로 나옴
  black: { label: "검은고딕", css: `"Black Han Sans", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.95, lang: "ko", load: () => import("@fontsource/black-han-sans/400.css") },
  gugi: { label: "구기", css: `"Gugi", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.92, lang: "ko", load: () => import("@fontsource/gugi/400.css") },
  moirai: { label: "모이라이", css: `"Moirai One", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.95, lang: "ko", load: () => import("@fontsource/moirai-one/400.css") },
  kirang: { label: "기랑해랑", css: `"Kirang Haerang", "Pretendard Variable", sans-serif`, weight: 400, scale: 1.05, lang: "ko", load: () => import("@fontsource/kirang-haerang/400.css") },
  single: { label: "싱글데이", css: `"Single Day", "Pretendard Variable", sans-serif`, weight: 400, scale: 1, lang: "ko", load: () => import("@fontsource/single-day/400.css") },
  vibes: { label: "Great Vibes", css: `"Great Vibes", "Pretendard Variable", sans-serif`, weight: 400, scale: 1.15, lang: "en", load: () => import("@fontsource/great-vibes/400.css") },
  sacra: { label: "Sacramento", css: `"Sacramento", "Pretendard Variable", sans-serif`, weight: 400, scale: 1.25, lang: "en", load: () => import("@fontsource/sacramento/400.css") },
  yellow: { label: "Yellowtail", css: `"Yellowtail", "Pretendard Variable", sans-serif`, weight: 400, scale: 1.1, lang: "en", load: () => import("@fontsource/yellowtail/400.css") },
  pacifico: { label: "Pacifico", css: `"Pacifico", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.92, lang: "en", load: () => import("@fontsource/pacifico/400.css") },
  abril: { label: "Abril Fatface", css: `"Abril Fatface", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.98, lang: "en", load: () => import("@fontsource/abril-fatface/400.css") },
  cinzel: { label: "Cinzel Decorative", css: `"Cinzel Decorative", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.82, lang: "en", load: () => import("@fontsource/cinzel-decorative/400.css") },
  pirata: { label: "Pirata One", css: `"Pirata One", "Pretendard Variable", sans-serif`, weight: 400, scale: 1.1, lang: "en", load: () => import("@fontsource/pirata-one/400.css") },
  press: { label: "Press Start 2P", css: `"Press Start 2P", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.6, lang: "en", load: () => import("@fontsource/press-start-2p/400.css") },
  grace: { label: "Covered By Your Grace", css: `"Covered By Your Grace", "Pretendard Variable", sans-serif`, weight: 400, scale: 1.15, lang: "en", load: () => import("@fontsource/covered-by-your-grace/400.css") },
  hachi: { label: "Hachi Maru Pop", css: `"Hachi Maru Pop", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.82, lang: "ja", load: () => import("@fontsource/hachi-maru-pop/400.css") },
  rampart: { label: "Rampart One", css: `"Rampart One", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.92, lang: "ja", load: () => import("@fontsource/rampart-one/400.css") },
  yusei: { label: "Yusei Magic", css: `"Yusei Magic", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.92, lang: "ja", load: () => import("@fontsource/yusei-magic/400.css") },
  daruma: { label: "Darumadrop One", css: `"Darumadrop One", "Yusei Magic", "Pretendard Variable", sans-serif`, weight: 400, scale: 1, lang: "ja", load: () => Promise.all([import("@fontsource/darumadrop-one/400.css"), import("@fontsource/yusei-magic/400.css")]) },
  slack: { label: "Slackside One", css: `"Slackside One", "Zen Kurenaido", "Pretendard Variable", sans-serif`, weight: 400, scale: 1, lang: "ja", load: () => Promise.all([import("@fontsource/slackside-one/400.css"), import("@fontsource/zen-kurenaido/400.css")]) },
  kurenaido: { label: "Zen Kurenaido", css: `"Zen Kurenaido", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.92, lang: "ja", load: () => import("@fontsource/zen-kurenaido/400.css") },
  dot: { label: "DotGothic16", css: `"DotGothic16", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.9, lang: "ja", load: () => import("@fontsource/dotgothic16/400.css") },
  tsukimi: { label: "Tsukimi Rounded", css: `"Tsukimi Rounded", "Pretendard Variable", sans-serif`, weight: 400, scale: 0.88, lang: "ja", load: () => import("@fontsource/tsukimi-rounded/400.css") },
} satisfies Record<string, FontInfo>;
export type DecoFont = keyof typeof DECO_FONTS;
export const fontInfo = (f: DecoFont): FontInfo => DECO_FONTS[f];
export const isDecoFont = (v: unknown): v is DecoFont => typeof v === "string" && Object.hasOwn(DECO_FONTS, v);

/** 새로 고를 수 있는 글씨체. 여기 없는 것은 예전에 쓴 글과 꾸미기 템플릿에서만 보임 */
export const FONT_CATALOG: DecoFont[] = [
  "novel", "petal", "pixel", "rough", "brush", "neat", "memo", "clean", "bold",
  "black", "gugi", "moirai", "kirang", "single",
  "vibes", "sacra", "yellow", "pacifico", "abril", "cinzel", "pirata", "press", "grace",
  "hachi", "rampart", "yusei", "daruma", "slack", "kurenaido", "dot", "tsukimi",
];
/** 처음부터 받아 둔 것. 나머지는 글씨체 관리에서 받음 */
export const FONT_STARTER: DecoFont[] = ["novel", "petal", "pixel", "rough", "brush", "neat", "memo", "clean", "bold", "single", "vibes", "hachi"];
export const DIARY_FONT: DecoFont = "brush"; // 새 일기의 기본

const loading = new Map<DecoFont, Promise<unknown>>();
/** 글씨체 CSS 받기. 한 번 받으면 다시 받지 않고, 실패하면 다음에 다시 */
export function loadFont(f: DecoFont): Promise<unknown> {
  const { load } = fontInfo(f);
  if (!load) return Promise.resolve();
  if (!loading.has(f)) {
    loading.set(
      f,
      load().catch(() => loading.delete(f)),
    );
  }
  return loading.get(f)!;
}
/** 저장 이미지에 그리기 전에: CSS 와 이 글에 쓰인 글자까지 */
export async function readyFont(f: DecoFont, size: number, text: string) {
  const { weight, css } = fontInfo(f);
  const font = `${weight} ${size}px ${css}`;
  await loadFont(f);
  await document.fonts.load(font, text).catch(() => {});
  return font;
}
/** 메모 · 편지 · 영수증 그림이 쓰는 손글씨 */
export const loadDecoFonts = () => Promise.all((["pen", "cute", "round", "soft", "melody", "gamja", "story", "dongle", "batang"] as DecoFont[]).map(loadFont));
