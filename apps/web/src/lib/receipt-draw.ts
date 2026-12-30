"use client";

// 오늘의 영수증 그리기. 같은 하루를 영수증형 · 티켓형 두 가지로 뽑음 (영수증 화면 · 저장 이미지 · 다이어리 · 스티커북이 같이 씀)

import { makeCanvas } from "@/lib/image";
import { MEMO_TINTS, type MemoTint } from "./memo";
import { EDIT, SANS, SCRIPT, SERIF, TICKET_TEXT, line, loadFonts, ticketPaper, type G } from "./memo-draw";
import { thermal, thermalHeight, type PenLoop, type Thermal } from "./object-draw";
import { doneRate, type Receipt } from "./receipt";
import type { DayGoal } from "@/lib/types";

export const FORMS = { receipt: "영수증", ticket: "티켓" } as const;
export type SlipForm = keyof typeof FORMS;
export const TICKET_SHAPE = 2.4;

export type DaySlip = {
  /** 2026.12.22 */
  date: string;
  /** 제목 아래 작은 글씨 */
  meta: string;
  rows: [label: string, value: string][];
  points: [label: string, value: string][];
  /** 오늘의 목표: 가격 자리에 달성률. 있으면 맨 위에 찍히고 합계도 달성률 */
  goals?: [label: string, value: string][];
  /** 목표 평균 달성률 % */
  done?: number | null;
  song?: string;
  /** 목표 달성률 %. 모르면 null */
  rate: number | null;
  total: number;
  code: string;
  /** 티켓의 세 칸 */
  cells: [label: string, value: string][];
};
const n = (v: number) => v.toLocaleString("ko-KR");

const goalRows = (goals: DayGoal[]) => goals.map((g): [string, string] => [g.name, `${g.percent}%`]);

export function slipOf(r: Receipt): DaySlip {
  const usage = r.goals.length ? r.usage.slice(0, 2) : r.usage; // 목표를 적은 날은 걸음을 짧게
  return {
    date: r.printedAt.slice(0, 10),
    meta: `NO. ${r.receiptNo}`,
    rows: usage.map((l) => [l.label, l.value]),
    points: r.points.map((l) => [l.label, l.value]),
    goals: goalRows(r.goals),
    done: r.done,
    song: r.song,
    rate: r.rate,
    total: r.total,
    code: r.barcode,
    cells: r.done === null ? [["STEPS", n(r.steps)], ["DISTANCE", r.usage[1].value], ["GOAL", `${r.rate}%`]] : [["DONE", `${r.done}%`], ...goalRows(r.goals).slice(0, 2)],
  };
}

const thermalOf = (s: DaySlip): Thermal => {
  const planned = !!s.goals?.length;
  const song: [string, string][] = s.song ? [["추천 음악", s.song]] : [];
  return {
    title: "Receipt",
    head: [`${s.date}  ${s.meta}`],
    groups: [s.goals ?? [], s.rows, planned ? [["포인트", `${n(s.total)}P`]] : s.points, song].filter((g) => g.length) as [string, string][][],
    bar: planned ? undefined : (s.rate ?? undefined),
    total: planned ? ["달성률", `${s.done ?? 0}%`] : ["합계", `${n(s.total)}P`],
    note: "내일 또 오세요",
    code: s.code,
  };
};
/** 가로 ÷ 세로 */
export const slipAspect = (s: DaySlip, form: SlipForm) => (form === "ticket" ? TICKET_SHAPE : 100 / thermalHeight(thermalOf(s)));

/** 글꼴은 loadFonts() 로 먼저 받아 둘 것 */
export function drawSlip(g: G, s: DaySlip, form: SlipForm, tint: MemoTint, w: number, loop = true): PenLoop | null {
  const t = MEMO_TINTS[tint];
  const u = w / 100;
  const h = w / slipAspect(s, form);
  if (form === "ticket") {
    ticketPaper(g, w, h, t.base, t.ink, s.code, "Admit one");
    g.save();
    g.translate(TICKET_TEXT * u, 0);
    g.fillStyle = t.ink;
    line(g, "Good Day", 5 * u, 14.6 * u, 40 * u, 13.6 * u, SCRIPT);
    line(g, s.date, 76 * u, 8.8 * u, 26 * u, 4.6 * u, EDIT, 400, "right");
    const [first, ...rest] = s.cells;
    line(g, first[1], 5 * u, 36.6 * u, 42 * u, 22 * u, EDIT);
    [...rest, [s.goals?.length ? "POINT" : "TOTAL", `${n(s.total)}P`]].forEach(([k, v], i) => {
      const y = (21.6 + i * 7.4) * u;
      g.fillStyle = `${t.ink}40`;
      g.fillRect(50 * u, y - 5.4 * u, 26 * u, 0.18 * u);
      g.fillStyle = t.ink;
      line(g, WORD[k] ?? k, 50 * u, y, 13 * u, 2.9 * u, SANS, 500);
      line(g, v, 76 * u, y, 16 * u, 5.4 * u, EDIT, 400, "right");
    });
    g.restore();
    return null;
  }
  return thermal(g, w, h, t, thermalOf(s), undefined, loop);
}
/** 티켓 칸 이름 */
const WORD: Record<string, string> = { MEETS: "맞대기", GOAL: "목표", DISTANCE: "거리", NAME: "이름", TOTAL: "합계", POINT: "포인트" };

export const slipCanvas = async (s: DaySlip, form: SlipForm, tint: MemoTint, w: number) => (await slipParts(s, form, tint, w)).canvas;
/** 출력 장면용: 동그라미를 빼고 그린 종이와, 동그라미가 들어갈 자리 */
export async function slipParts(s: DaySlip, form: SlipForm, tint: MemoTint, w: number, loop = true) {
  await loadFonts();
  const words = [...s.rows, ...s.points, ...s.cells, ...(s.goals ?? [])].flat().join("") + (s.song ?? "") + s.meta;
  await document.fonts.load(`700 40px ${SERIF}`, words).catch(() => {}); // 값에 붙는 "보 · 번" 도 명조로
  const [c, g] = makeCanvas(w, w / slipAspect(s, form));
  const ring = drawSlip(g, s, form, tint, c.width, loop);
  return { canvas: c, ring };
}

const base = (day: string, steps: number, total: number) => ({ date: day.replaceAll("-", "."), points: [], total, code: `${day.replaceAll("-", "")}${steps}` });
/** 다이어리에 붙는 그날의 영수증 */
export const diarySlip = (r: { day: string; steps: number; goal: number; meets: number; new_friends: number; points: number; goals?: DayGoal[]; song?: string }): DaySlip => {
  const goals = r.goals ?? [];
  const done = doneRate(goals);
  const rate = Math.floor((r.steps * 100) / Math.max(1, r.goal));
  return {
    ...base(r.day, r.steps, r.points),
    meta: "PAIRY DIARY",
    rows: [["걸음", `${n(r.steps)}보`], ["거리", `${((r.steps * 0.72) / 1000).toFixed(2)}km`], ...(r.meets ? [["맞대기", `${r.meets}번`] as [string, string]] : []), ...(r.new_friends ? [["새 친구", `${r.new_friends}명`] as [string, string]] : [])],
    goals: goalRows(goals),
    done,
    song: r.song,
    rate,
    cells: done === null ? [["STEPS", n(r.steps)], r.meets ? ["MEETS", String(r.meets)] : ["DISTANCE", `${((r.steps * 0.72) / 1000).toFixed(1)}km`], ["GOAL", `${rate}%`]] : [["DONE", `${done}%`], ...goalRows(goals).slice(0, 2)],
  };
};
/** 그룹 스티커북에 붙는 영수증 (누구 것인지 적힘) */
export const bookSlip = (r: { nickname: string; steps: number; km: number; points: number }, day: string): DaySlip => ({
  ...base(day, r.steps, r.points),
  meta: r.nickname,
  rows: [["걸음", `${n(r.steps)}보`], ["거리", `${r.km}km`], ["받는 사람", r.nickname]],
  rate: null,
  cells: [["STEPS", n(r.steps)], ["DISTANCE", `${r.km}km`], ["NAME", r.nickname]],
});
/** 저장된 값 읽기. 예전에 붙인 것은 핑크 영수증으로 */
export const readForm = (v: unknown): SlipForm => (v === "ticket" ? "ticket" : "receipt");
export const readTint = (v: unknown): MemoTint => (typeof v === "string" && v in MEMO_TINTS ? (v as MemoTint) : "pink");
