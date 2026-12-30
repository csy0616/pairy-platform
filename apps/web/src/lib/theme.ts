// =============================================================
//  테마 (마이 > 테마)
//   - 고른 값은 이 기기(localStorage)에만 저장
//   - <html data-theme data-bg data-dark> 만 바꾸고, 실제 색은 app/themes.css 의 변수가 정함
//   - 첫 화면이 그려지기 전에 THEME_BOOT 스크립트가 먼저 실행돼서 기본 테마가 번쩍이지 않음
// =============================================================

export const THEMES = {
  clean: { label: "깔끔", desc: "흰 바탕, 기본", bg: "#F8F5F8", accent: "#E0307F" },
  dream: { label: "드림", desc: "파스텔 유리", bg: "#EDE7F6", accent: "#9E8DD6" },
  fairy: { label: "페어리", desc: "라벤더 → 민트 동화", bg: "linear-gradient(180deg,#E6DDF8,#D3F4EC)", accent: "#6E5BB8" },
  gyaru: { label: "갸루", desc: "크리스털 하트 · 젤리", bg: "#FFD9EC url(/backgrounds/crystal.webp) center/cover", accent: "#FF3E9E" },
  mono: { label: "모노", desc: "화이트 · 무채색", bg: "#F6F6F7", accent: "#111114" },
} as const;
export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const isThemeId = (v: unknown): v is ThemeId => typeof v === "string" && v in THEMES;

export const BACKGROUNDS = {
  auto: "테마 기본",
  crystal: "크리스털 하트",
  pearl: "진주 리본",
  pinkbubble: "핑크 버블",
  lavbubble: "라벤더 버블",
  aurora: "오로라",
  leopard: "핑크 레오파드",
  plaid: "핑크 체크",
  pinkzebra: "핑크 지브라",
  zebra: "블랙 지브라",
  lavender: "라벤더",
  mintdot: "민트 도트",
  piano: "피아노 레이스",
  ribbon: "리본",
  pinkdot: "핑크 도트",
  plain: "단색",
  photo: "내 사진",
} as const;
export type BackgroundId = keyof typeof BACKGROUNDS;
export const BACKGROUND_IDS = Object.keys(BACKGROUNDS) as BackgroundId[];

export type ThemePrefs = {
  theme: ThemeId;
  bg: BackgroundId;
  /** 모노 테마: 저녁 7시 ~ 아침 7시에 블랙 바탕 */
  nightDark: boolean;
  /** 팸 화면은 방장이 고른 테마로 보기 */
  useFamTheme: boolean;
};
export const DEFAULT_PREFS: ThemePrefs = { theme: "clean", bg: "auto", nightDark: true, useFamTheme: true };

export const THEME_KEY = "pairy-theme";
export const BG_PHOTO_KEY = "pairy-bg-photo";

/** 저녁 7시 ~ 아침 7시 */
export const isNight = (hour: number) => hour >= 19 || hour < 7;

export const isDark = (p: Pick<ThemePrefs, "theme" | "nightDark">, hour: number) => p.theme === "mono" && p.nightDark && isNight(hour);

export function normalizePrefs(raw: unknown): ThemePrefs {
  const o = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof ThemePrefs, unknown>>;
  return {
    theme: isThemeId(o.theme) ? o.theme : DEFAULT_PREFS.theme,
    bg: typeof o.bg === "string" && o.bg in BACKGROUNDS ? (o.bg as BackgroundId) : DEFAULT_PREFS.bg,
    nightDark: typeof o.nightDark === "boolean" ? o.nightDark : DEFAULT_PREFS.nightDark,
    useFamTheme: typeof o.useFamTheme === "boolean" ? o.useFamTheme : DEFAULT_PREFS.useFamTheme,
  };
}

/** <head> 에서 가장 먼저 실행. isDark · normalizePrefs 와 같은 규칙을 짧게 옮긴 것 */
export const THEME_BOOT = `(function(){try{
var p=JSON.parse(localStorage.getItem("${THEME_KEY}")||"{}"),d=document.documentElement,h=new Date().getHours(),t=p.theme;
if(!/^(${THEME_IDS.join("|")})$/.test(t))t="clean";
d.dataset.theme=t;
if(/^(${BACKGROUND_IDS.join("|")})$/.test(p.bg)&&p.bg!=="auto")d.dataset.bg=p.bg;
if(t==="mono"&&p.nightDark!==false&&(h>=19||h<7))d.dataset.dark="1";
var ph=p.bg==="photo"&&localStorage.getItem("${BG_PHOTO_KEY}");
if(ph)d.style.setProperty("--bg-photo",'url("'+ph+'")');
}catch(e){}})();`;
