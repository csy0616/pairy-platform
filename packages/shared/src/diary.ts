// 다이어리: 하루에 한 장. 나만 봄

export const DIARY_NOTE_MAX = 300; // 일기 글자 수 (줄바꿈 포함)

/** day = YYYY-MM-DD. items · strokes 의 모양은 화면(lib/diary.ts)이 정하고, 저장하는 쪽은 그대로 넣고 꺼냄 */
export type DiaryDay<Item = unknown, Stroke = unknown> = { day: string; paper: string; note: string; items: Item[]; strokes: Stroke[]; /** 일기 글씨체 */ font?: string; /** 그날의 노래들 */ bgm?: unknown[] };

/** 그날의 영수증 재료 */
export type DayReceipt = { day: string; steps: number; goal: number; meets: number; new_friends: number };

/** 하루의 목표와 추천 음악 (영수증에 찍힘). 나만 봄 */
export type DayGoal = { name: string; /** 0 ~ 100 */ percent: number };
export type DayLog = { goals: DayGoal[]; song: string };
export const GOALS_MAX = 6;
export const GOAL_NAME_MAX = 12;
export const SONG_MAX = 40;

export interface DiaryApi {
  /** 쓴 날짜들 (오래된 것부터) */
  listDiary(): Promise<string[]>;
  getDiary(day: string): Promise<DiaryDay | null>;
  /** 그 달(YYYY-MM)에 쓴 것 모두 */
  getDiaryMonth(month: string): Promise<DiaryDay[]>;
  saveDiary(d: DiaryDay): Promise<void>;
  deleteDiary(day: string): Promise<void>;
  /** 아직 안 적은 날은 null */
  getDayLog(day: string): Promise<DayLog | null>;
  /** 가장 최근에 적은 목표 이름들 (새 날에 이어 쓰려고) */
  lastGoals(): Promise<string[]>;
  saveDayLog(day: string, log: DayLog): Promise<void>;
  getDayReceipt(day: string): Promise<DayReceipt>;
  /** 사진 id -> 잠깐만 열리는 주소. 지워졌거나 볼 수 없으면 빠짐 */
  photoUrls(ids: string[]): Promise<Record<string, string>>;
}
