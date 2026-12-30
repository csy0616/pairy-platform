// 편지로 받기: 명함이나 사진을 받으면 봉투부터 열리는 장면
//   - 보고 싶은 사람만. 고른 적이 없으면 용도가 "명함과 포트폴리오"인 사람에게는 안 나옴
//   - 업무용 명함을 받은 사람에게도 안 나옴 (거래처에서 열었을 때 당황하지 않게)
//   - 같은 편지는 이 기기에서 한 번만
import type { Purpose } from "@/lib/types";
import type { ThemeId } from "@/lib/theme";

export const SEALS = { theme: "테마에 맞게", pink: "핑크", mint: "민트", red: "레드" } as const;
export type SealPick = keyof typeof SEALS;
export type SealColor = Exclude<SealPick, "theme">;
export type LetterPrefs = { /** 고른 적이 없으면 null */ on: boolean | null; seal: SealPick };
export const LETTER_DEFAULT: LetterPrefs = { on: null, seal: "theme" };

/** 봉투 그림 폴더 (public/letter). 모노는 밤에 블랙 */
export type EnvelopeId = ThemeId | "dark";
const THEME_SEAL: Record<EnvelopeId, SealColor> = { clean: "pink", dream: "mint", fairy: "pink", gyaru: "red", mono: "red", dark: "red" };
export const sealOf = (pick: SealPick, env: EnvelopeId): SealColor => (pick === "theme" ? THEME_SEAL[env] : pick);

export const letterOn = (p: LetterPrefs, mine: Purpose | null) => p.on ?? mine !== "portfolio";
export const shouldOpen = (o: { prefs: LetterPrefs; mine: Purpose | null; from: Purpose | null; seen: boolean }) => !o.seen && o.from !== "portfolio" && letterOn(o.prefs, o.mine);

export function normalizeLetter(raw: unknown): LetterPrefs {
  const o = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof LetterPrefs, unknown>>;
  return { on: typeof o.on === "boolean" ? o.on : null, seal: typeof o.seal === "string" && o.seal in SEALS ? (o.seal as SealPick) : "theme" };
}
