"use client";

import { idbDel, idbGet, idbSet } from "@/lib/idb";
import type { MiniMember } from "@/lib/types";
import type { FrontColor, FrontId } from "./front";
import { readLayout, type LayoutId } from "./layout";
import type { PatternId } from "./patterns";
import { TONES, type ToneId } from "./tone";

/** 찍고 나서 아직 저장하지 않은 네컷. 새로고침해도 이어서 꾸밀 수 있게 이 기기에만 둠 */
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

const KEY = "booth-draft"; // 하나만 둠. 새로 찍으면 바뀜
export const saveDraft = (d: BoothDraft) => idbSet(KEY, d);
export const loadDraft = async (id: string) => {
  const d = await idbGet<BoothDraft>(KEY);
  return d?.id === id ? { ...d, layout: readLayout(d.layout), tone: d.tone && d.tone in TONES ? d.tone : ("none" as const) } : null;
};
export const clearDraft = () => idbDel(KEY);
