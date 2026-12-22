"use client";

import { idbDel, idbGet, idbSet } from "@/lib/idb";
import type { MiniMember } from "@/lib/types";
import type { CutCount } from "./layout";
import type { PatternId } from "./patterns";

/** 찍고 나서 아직 저장하지 않은 네컷. 새로고침해도 이어서 꾸밀 수 있게 이 기기에만 둠 */
export type BoothDraft = {
  id: string;
  cuts: Blob[]; // 보정한 컷
  originals: Blob[]; // 보정 전. 보정을 안 했으면 빈 배열
  layout: CutCount;
  frame: PatternId;
  people: MiniMember[];
  myName: string;
  steps: number;
  /** 한 명과 찍을 때만: 지금까지 맞댄 횟수 */
  meetCount: number | null;
  takenAt: string;
};

const KEY = "booth-draft"; // 하나만 둠. 새로 찍으면 바뀜
export const saveDraft = (d: BoothDraft) => idbSet(KEY, d);
export const loadDraft = async (id: string) => {
  const d = await idbGet<BoothDraft>(KEY);
  return d?.id === id ? d : null;
};
export const clearDraft = () => idbDel(KEY);
