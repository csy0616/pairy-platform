// 손그림 낙서: 100×100 칸 안의 선. line 은 선 굵기(없으면 7). 네온펜 · 두 겹펜 등 펜 종류 그대로 그려짐
export const DOODLES = {
  heart: { label: "하트", d: "M50 88C22 68 8 50 11 31 14 14 38 10 50 32 60 9 87 13 89 31c3 19-13 39-41 58" },
  hearts: { label: "겹하트", d: "M36 74C16 60 6 46 9 32c3-13 20-15 28 1 7-17 26-14 27 0 1 15-11 28-29 42M70 92C57 83 51 74 53 65c2-8 13-9 18 1 5-10 17-8 17 1 0 9-7 17-19 26" },
  star: { label: "별", d: "M50 8 62 38 94 40 69 60 78 92 50 74 21 91 31 60 6 39 39 37 52 7" },
  sparkle: { label: "반짝", d: "M50 6C53 34 62 45 92 50 62 55 54 66 50 94 46 66 37 55 8 50 38 45 47 34 50 6M84 12v18M75 21h18M16 74v14M9 81h14" },
  crown: { label: "왕관", d: "M14 80 6 28 32 54 50 14 68 54 94 27 86 80 14 80M20 92 81 91" },
  ribbon: { label: "리본", d: "M50 46C34 18 8 16 9 42c1 24 27 24 41 6 14 18 40 18 41-6 1-26-25-24-41 4M46 54 28 88M54 54 73 87" },
  flower: { label: "꽃", d: "M50 38C36 14 64 8 59 36 80 18 96 42 66 48 94 60 76 84 57 62 62 92 34 92 43 63 22 82 6 58 35 49 6 40 22 16 42 37M50 44a7 7 0 1 0 .1 0" },
  halo: { label: "천사 링", d: "M50 34C18 34 6 46 7 54c1 10 21 15 43 15s43-6 43-15c0-10-17-20-43-20M24 20 18 8M50 16V2M76 20 83 8" },
  cat: { label: "고양이 귀", d: "M7 55C7 41 9 28 13 15 21 18 28 23 35 30M65 30C72 23 79 18 87 15 91 28 93 41 93 55", line: 4.6 },
  bunny: { label: "토끼 귀", d: "M24 92C12 62 10 14 23 10 36 7 41 46 40 82M60 82C59 46 64 7 77 10 90 14 88 62 76 92", line: 5 },
  whisker: { label: "수염", d: "M6 34 30 42M4 54 29 53M8 74 31 63M94 34 70 42M96 54 71 53M92 74 69 63" },
  bolt: { label: "번개", d: "M60 5 20 56 48 54 36 95 82 40 53 42 61 5" },
  spiral: { label: "빙글", d: "M50 52C58 44 64 58 52 64 36 70 26 50 38 36 54 20 82 32 80 58 78 86 42 98 20 78" },
  wave: { label: "물결", d: "M4 52C14 28 26 28 34 50 42 72 54 72 62 50 70 28 82 28 96 50" },
  bubble: { label: "말풍선", d: "M50 12C18 12 6 28 7 44c1 17 16 27 32 29L34 92 56 73c26-1 38-14 37-30C92 24 78 12 49 12" },
  note: { label: "음표", d: "M34 78C34 66 12 68 12 80s22 13 22-2V22L82 12V68C82 56 60 58 60 70s22 13 22-2" },
  arrow: { label: "화살표", d: "M8 62C30 32 58 30 88 44M66 26 90 44 68 66" },
  zzz: { label: "쿨쿨", d: "M8 58H34L8 92H36M40 34H62L40 62H64M68 12H86L68 34H88" },
  rays: { label: "짜잔", d: "M50 30V6M66 35 78 14M77 47 97 34M34 35 22 14M23 47 3 34" },
  under: { label: "밑줄", d: "M4 48C34 38 66 38 96 44 66 46 36 52 16 62 46 56 70 56 88 60" },
  stars: { label: "별 셋", d: "M34 34 40 50 57 50 43 60 48 77 34 67 20 77 25 60 11 50 28 50 34 34M74 10 78 21 90 21 80 28 84 40 74 33 64 40 68 28 58 21 70 21 74 10M78 62 81 71 91 71 83 77 86 87 78 81 70 87 73 77 65 71 75 71 78 62", line: 4 },
  smile: { label: "웃음", d: "M50 8C24 8 8 27 8 51c0 25 18 41 42 41s42-17 42-42C92 25 75 8 50 8M35 36v12M65 36v12M28 62C36 78 64 78 72 62" },
  check: { label: "체크", d: "M10 54C20 62 28 72 34 84 46 54 64 30 92 12" },
  circle: { label: "동그라미", d: "M62 14C30 6 6 26 8 52c2 26 28 38 52 34 24-4 36-22 32-42C88 22 62 10 34 20" },
  frame: { label: "네모 테두리", d: "M8 12C34 7 66 9 93 8 90 34 94 66 92 91 66 94 34 90 8 93 11 66 6 38 9 10" },
} as const satisfies Record<string, { label: string; d: string; line?: number }>;
export type DoodleId = keyof typeof DOODLES;
/** 낙서의 선 굵기 */
export const doodleLine = (d: DoodleId) => ("line" in DOODLES[d] ? (DOODLES[d] as { line: number }).line : 7);
export const DOODLE_IDS = Object.keys(DOODLES) as DoodleId[];

/** 머리나 얼굴에 맞춰 붙는 낙서. scale = 얼굴 폭의 몇 배, up = 기준점보다 위로 (낙서 크기의 비율) */
export const DOODLE_ON_FACE = {
  cat: { at: "top", scale: 1.5, up: -0.13 },
  bunny: { at: "top", scale: 1, up: 0.36 },
  halo: { at: "top", scale: 1.05, up: 0.2 },
  crown: { at: "top", scale: 0.7, up: 0.3 },
  whisker: { at: "face", scale: 1.15, up: -0.14 },
} as const satisfies Partial<Record<DoodleId, { at: "top" | "face"; scale: number; up: number }>>;
export type FaceDoodle = keyof typeof DOODLE_ON_FACE;
export const isFaceDoodle = (d: DoodleId): d is FaceDoodle => d in DOODLE_ON_FACE;
