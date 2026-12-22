// 바인더 꾸미기 페이지 (월별 다이어리). 나만 봄

export const DIARY_PAGES = 5; // 한 달에 몇 장까지

/** month = YYYY-MM. items · strokes 의 모양은 화면(lib/diary.ts)이 정하고, 저장하는 쪽은 그대로 넣고 꺼냄 */
export type DiaryPage<Item = unknown, Stroke = unknown> = { month: string; page: number; paper: string; items: Item[]; strokes: Stroke[] };

export interface DiaryApi {
  /** 만들어 둔 장 (달 · 번호만) */
  listDiary(): Promise<{ month: string; page: number }[]>;
  getDiaryPage(month: string, page: number): Promise<DiaryPage | null>;
  saveDiaryPage(p: DiaryPage): Promise<void>;
  deleteDiaryPage(month: string, page: number): Promise<void>;
  /** 사진 id -> 잠깐만 열리는 주소. 지워졌거나 볼 수 없으면 빠짐 */
  photoUrls(ids: string[]): Promise<Record<string, string>>;
}
