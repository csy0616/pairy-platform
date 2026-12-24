"use client";

// 꾸미던 스티커사진. 완성한 뒤에도 최근 것 몇 개는 스티커 · 글씨가 붙기 전 상태로 남겨서 이어서 꾸밀 수 있음. 이 기기에만 둠

import { idbDel, idbGet, idbSet } from "@/lib/idb";
import type { MiniMember } from "@/lib/types";
import type { CutFronts } from "./compose";
import { EMPTY_DECO, type Deco } from "./deco";
import type { FrontColor, FrontId } from "./front";
import { readLayout, type LayoutId } from "./layout";
import type { PatternId } from "./patterns";
import { toneOf, type ToneId } from "./tone";

export type BoothDraft = {
  id: string;
  cuts: Blob[]; // 보정한 컷
  originals: Blob[]; // 보정 전. 보정을 안 했으면 빈 배열
  layout: LayoutId;
  frame: PatternId;
  /** 찍을 때 고른 사진 프레임 */
  front?: FrontId;
  frontColor?: FrontColor;
  /** 찍을 때 켜 둔 사진 필터. 컷에는 아직 입히지 않은 것이라 꾸미기에서 바꿀 수 있음 */
  tone?: ToneId;
  people: MiniMember[];
  myName: string;
  steps: number;
  /** 한 명과 찍을 때만: 지금까지 맞댄 횟수 */
  meetCount: number | null;
  takenAt: string;
};
export type StampOn = { name: boolean; date: boolean; steps: boolean; meet: boolean };
/** 지금까지 꾸민 것. 사진은 들어 있지 않아 가벼움 */
export type BoothWork = {
  deco: Deco;
  fronts: CutFronts;
  front: FrontId;
  frontColor: FrontColor;
  frame: PatternId;
  scene: PatternId | null;
  tone: ToneId;
  flips: boolean[];
  on: StampOn;
  /** 이미 앨범에 넣었으면 그 사진. 다시 완성하면 새로 넣지 않고 이 사진을 바꿈 */
  photoId: string | null;
};

/** 처음 꾸미기를 열었을 때 */
export const startWork = (d: BoothDraft): BoothWork => ({
  deco: EMPTY_DECO,
  fronts: [],
  front: d.front ?? "none",
  frontColor: d.frontColor ?? "white",
  frame: d.frame,
  scene: null,
  tone: d.tone ?? "none",
  flips: [],
  on: { name: false, date: true, steps: true, meet: (d.meetCount ?? 0) > 0 },
  photoId: null,
});

const KEEP = 5;
const LIST = "booth-drafts"; // 새것부터
const PHOTOS = (id: string) => `booth-draft:${id}`;
const WORK = (id: string) => `booth-work:${id}`;
type Entry = { id: string; photoId: string | null };
/** 저장할 자리가 없어도 이어서 꾸밀 수 있게 메모리에도 둠 */
let held: { draft: BoothDraft; work: BoothWork | null } | null = null;

/** 새로 찍으면 완성하지 않은 것은 버리고, 완성한 것은 새것부터 몇 개만 남김 */
export const keepList = (list: Entry[], id: string) => {
  const keep = [{ id, photoId: null }, ...list.filter((e) => e.photoId && e.id !== id)].slice(0, KEEP);
  return { keep, drop: list.filter((e) => !keep.some((k) => k.id === e.id)) };
};

const readList = async () => (await idbGet<Entry[]>(LIST).catch(() => undefined)) ?? [];
const drop = async (list: Entry[]) => {
  for (const { id } of list) await Promise.all([idbDel(PHOTOS(id)), idbDel(WORK(id))]).catch(() => {});
};

export async function saveDraft(d: BoothDraft) {
  held = { draft: d, work: null };
  await idbDel("booth-draft").catch(() => {}); // 하나만 두던 때의 자리
  const { keep, drop: old } = keepList(await readList(), d.id);
  await drop(old);
  try {
    await idbSet(PHOTOS(d.id), d);
    await idbSet(LIST, keep);
  } catch {
    // 자리가 모자라면 예전 것을 비우고 한 번 더
    await drop(keep);
    await idbSet(PHOTOS(d.id), d).catch(() => idbDel(PHOTOS(d.id)).catch(() => {}));
    await idbSet(LIST, keep.slice(0, 1)).catch(() => {});
  }
}

export async function loadDraft(id: string): Promise<{ draft: BoothDraft; work: BoothWork } | null> {
  const mine = held?.draft.id === id ? held : null;
  const d = mine?.draft ?? (await idbGet<BoothDraft>(PHOTOS(id)));
  if (d?.id !== id) return null;
  const draft = { ...d, layout: readLayout(d.layout), tone: toneOf(d.tone) };
  const work = mine?.work ?? (await idbGet<BoothWork>(WORK(id)).catch(() => undefined));
  return { draft, work: { ...startWork(draft), ...work, tone: toneOf(work?.tone ?? draft.tone) } };
}

/** 꾸미는 동안 저절로 저장 */
export async function saveWork(id: string, work: BoothWork) {
  if (held?.draft.id === id) held.work = work;
  await idbSet(WORK(id), work).catch(() => {});
  if (!work.photoId) return;
  const list = await readList();
  if (list.some((e) => e.id === id && e.photoId !== work.photoId)) await idbSet(LIST, list.map((e) => (e.id === id ? { id, photoId: work.photoId } : e))).catch(() => {});
}

/** 앨범의 사진을 이어서 꾸밀 수 있으면 그 번호 */
export const draftOf = async (photoId: string) => (await readList()).find((e) => e.photoId === photoId)?.id ?? null;
/** 사진을 지우면 꾸미던 것도 같이 */
export async function forgetPhoto(photoId: string) {
  const list = await readList();
  const gone = list.filter((e) => e.photoId === photoId);
  if (!gone.length) return;
  if (gone.some((e) => e.id === held?.draft.id)) held = null;
  await drop(gone);
  await idbSet(LIST, list.filter((e) => !gone.includes(e))).catch(() => {});
}
/** 이 기기의 자리를 비움. 비운 것이 있으면 true */
export async function freeDrafts(except: string) {
  const list = await readList();
  const old = list.filter((e) => e.id !== except);
  await drop(old);
  await idbSet(LIST, list.filter((e) => e.id === except)).catch(() => {});
  return old.length > 0;
}
