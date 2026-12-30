// 영수증의 추천 음악: 직접 적은 것이 먼저. 비워 두면 그날 다이어리에 넣은 BGM 첫 곡

import { api } from "@/lib/api";
import { SONG_MAX, type DayLog } from "@/lib/types";
import { readBgm, trackName } from "./bgm";

/** 그날 BGM 의 노래 이름들. 링크만 넣어 제목이 없는 것은 뺌 */
export const songsOf = (bgm: unknown): string[] => [...new Set(readBgm(bgm).filter((t) => t.title).map((t) => trackName(t).slice(0, SONG_MAX)))];
export const withSong = (log: DayLog | null, songs: string[]): DayLog | null => (log?.song.trim() || !songs.length ? log : { goals: log?.goals ?? [], song: songs[0] });

/** log = 직접 적은 것, songs = 그날 BGM. 찍을 때는 withSong 으로 */
export async function loadDayLog(day: string) {
  const [log, diary] = await Promise.all([api.getDayLog(day).catch(() => null), api.getDiary(day).catch(() => null)]);
  return { log, songs: songsOf(diary?.bgm) };
}
