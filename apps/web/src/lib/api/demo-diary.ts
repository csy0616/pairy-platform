import { idbDel, idbGet, idbKeys, idbSet } from "@/lib/idb";
import type { DiaryApi, DiaryPage } from "@/lib/types";
import { demoPhotos } from "./demo-photos";

// 데모 다이어리: 이 브라우저의 IndexedDB 에만 저장
const PREFIX = "demo-diary:";
const key = (month: string, page: number) => `${PREFIX}${month}:${page}`;

export const demoDiary: DiaryApi = {
  async listDiary() {
    return (await idbKeys(PREFIX))
      .map((k) => k.slice(PREFIX.length).split(":"))
      .map(([month, page]) => ({ month, page: Number(page) }))
      .sort((a, b) => a.month.localeCompare(b.month) || a.page - b.page);
  },
  getDiaryPage: async (month, page) => (await idbGet<DiaryPage>(key(month, page))) ?? null,
  async saveDiaryPage(p) {
    await idbSet(key(p.month, p.page), p);
  },
  async deleteDiaryPage(month, page) {
    await idbDel(key(month, page));
  },
  async photoUrls(ids) {
    const all = await Promise.all(ids.map((id) => demoPhotos.getPhoto(id)));
    return Object.fromEntries(all.flatMap((p) => (p ? [[p.id, p.url]] : [])));
  },
};
