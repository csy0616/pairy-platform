import { idbDel, idbGet, idbKeys, idbSet } from "@/lib/idb";
import type { DiaryApi, DiaryDay } from "@/lib/types";
import { demoPhotos } from "./demo-photos";

// 데모 다이어리: 이 브라우저의 IndexedDB 에만 저장
const PREFIX = "demo-day:";

export const demoDiary: Omit<DiaryApi, "getDayReceipt"> = {
  listDiary: async () => (await idbKeys(PREFIX)).map((k) => k.slice(PREFIX.length)).sort(),
  getDiary: async (day) => (await idbGet<DiaryDay>(PREFIX + day)) ?? null,
  async getDiaryMonth(month) {
    const keys = (await idbKeys(PREFIX + month)).sort().reverse();
    return (await Promise.all(keys.map((k) => idbGet<DiaryDay>(k)))).filter((d): d is DiaryDay => !!d);
  },
  async saveDiary(d) {
    await idbSet(PREFIX + d.day, d);
  },
  async deleteDiary(day) {
    await idbDel(PREFIX + day);
  },
  async photoUrls(ids) {
    const all = await Promise.all(ids.map((id) => demoPhotos.getPhoto(id)));
    return Object.fromEntries(all.flatMap((p) => (p ? [[p.id, p.url]] : [])));
  },
};
