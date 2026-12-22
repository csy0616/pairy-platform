// 다이어리: 하루에 한 장. 나만 봄

export const DIARY_NOTE_MAX = 40; // 한 줄 일기 글자 수

/** day = YYYY-MM-DD. items · strokes 의 모양은 화면(lib/diary.ts)이 정하고, 저장하는 쪽은 그대로 넣고 꺼냄 */
export type DiaryDay<Item = unknown, Stroke = unknown> = { day: string; paper: string; note: string; items: Item[]; strokes: Stroke[] };

/** 그날의 영수증 재료 */
export type DayReceipt = { day: string; steps: number; goal: number; meets: number; new_friends: number };

export interface DiaryApi {
  /** 쓴 날짜들 (오래된 것부터) */
  listDiary(): Promise<string[]>;
  getDiary(day: string): Promise<DiaryDay | null>;
  /** 그 달(YYYY-MM)에 쓴 것 모두 */
  getDiaryMonth(month: string): Promise<DiaryDay[]>;
  saveDiary(d: DiaryDay): Promise<void>;
  deleteDiary(day: string): Promise<void>;
  getDayReceipt(day: string): Promise<DayReceipt>;
  /** 사진 id -> 잠깐만 열리는 주소. 지워졌거나 볼 수 없으면 빠짐 */
  photoUrls(ids: string[]): Promise<Record<string, string>>;
}
