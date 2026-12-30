"use client";

// 페어리 깜짝 방문: 언제 올지, 어디에는 안 올지, 무슨 말을 할지

import { useSyncExternalStore } from "react";
import { timeLabel } from "./fairy";

/** 급하거나, 찍거나, 꾸미거나, 쓰는 중인 화면에는 안 옴. 페어리 방에는 이미 있음 */
const QUIET = [/^\/$/, /^\/(fall|alerts|login|signup|start|auth|terms|privacy|monitor|fairy|device|booth)(\/|$)/, /^\/receipt\/deco$/, /^\/fam\/(new|join)$/, /^\/fam\/[^/]+\/book\/./, /^\/post\/new$/, /^\/card\/.+/, /^\/settings\/(safety|account)$/];
export const mayVisit = (path: string) => !QUIET.some((re) => re.test(path));

/** 얼마나 자주 올지 */
export const PACES = { some: "가끔", once: "하루 한 번", off: "안 오기" } as const;
export type Pace = keyof typeof PACES;
/** 오늘 온 기록. sent = 돌려보낸 횟수 */
export type Log = { day: string; count: number; sent: number; at: number };
/** 지난 방문에서 이만큼은 지나야 또 옴 (ms) */
export const REST = 90 * 60_000;
export const A_DAY = 3;
/** 하루 첫 만남은 꼭. 그다음은 푹 쉬었다가 가끔, 하루 세 번까지. 돌려보내면 그날은 더 안 옴 */
export function willVisit(log: Log | null, day: string, now: number, dice: number, pace: Pace = "some", rate = 0.3) {
  if (pace === "off") return false;
  if (!log || log.day !== day) return true;
  if (pace === "once" || log.sent > 0 || log.count >= A_DAY) return false;
  return now - log.at >= REST && dice < rate;
}

const TIME: [from: number, lines: string[]][] = [
  [0, ["아직 안 자요? 저도 몰래 나왔어요", "내일의 나를 위해 이제 눈 감기!", "새벽 감성 주의보 발령 중이에요"]],
  [5, ["좋은 아침! 오늘도 파이팅!", "일어난 것만으로 이미 반은 성공!", "오늘 하루, 느낌이 좋은데요?", "좋은 하루 보내요! 제가 별가루 뿌려 뒀어요"]],
  [11, ["점심 메뉴 정했어요? 제일 중요한 건데", "밥은 먹고 하는 거죠?", "맛점하고 와요. 자리는 제가 지킬게요"]],
  [14, ["졸리죠? 저도요. 조금만 더 파이팅!", "당 떨어질 시간! 간식 타임 가질까요?", "기지개 한 번 켜고 갈게요. 쭈욱!"]],
  [18, ["오늘도 수고했어요. 진짜로요", "오늘의 나, 칭찬 스티커 백 장!", "저녁은 맛있는 걸로 먹어요. 약속!"]],
  [22, ["오늘 하루 마감! 고생했어요", "걱정은 제가 들고 갈게요. 잘 자요", "폰은 조금만 더 보고 자는 거예요?"]],
];
const ANY = [
  "짠! 응원 배달 왔어요", "지나가던 요정인데요, 파이팅!", "별가루 무료 나눔 중이에요!", "방금 저 멋있게 날았죠?", "쉬는 것도 실력이에요", "텐션 떨어지면 말해요. 나눠 줄게요",
  "오늘 좀 멋진데요? 거울 봤어요?", "그냥 보고 싶어서 왔어요", "고민은 별가루로 덮어 버려요!", "할 수 있다! 아니면 내일 하자!", "완벽 말고 완료! 그거면 돼요", "바빠 보여서 살짝만 왔다 갈게요",
];
const PLACE: [RegExp, string[]][] = [
  [/^\/fam/, ["이 멤버 조합, 케미 무슨 일이에요?", "다 같이 걸으면 산책도 추억이에요", "여기 분위기 좋은데요? 저도 껴 줘요!"]],
  [/^\/binder\/diary/, ["한 줄만 써도 기록 성공!", "안 훔쳐봤어요. 진짜예요…", "오늘의 주인공은 누구? 바로 나!", "이 페이지 감성 뭐예요? 너무 좋다"]],
  [/^\/binder/, ["이 컬렉션, 저도 탐나는데요?", "빈칸은 추억 넣을 자리예요"]],
  [/^\/photo/, ["이건 프로필 사진 각인데요?", "다들 표정이 백 점이에요!", "사진첩 구경은 시간 순삭이죠"]],
  [/^\/(friends|feed|u)/, ["안부 한마디, 지금이 딱이에요", "친구 구경 재밌죠? 저도요"]],
  [/^\/steps/, ["한 걸음도 걸음이에요!", "오늘 발걸음이 가벼워 보여요"]],
  [/^\/receipt/, ["오늘 하루, 환불 불가예요. 너무 좋아서", "오늘도 알차게 썼네요!"]],
  [/^\/home/, ["왔어요? 기다렸잖아요!", "오늘은 뭐 하고 놀까요?"]],
];
/** 톡 건드리면 */
export const TICKLED = ["꺄, 간지러워요!", "하이파이브! 짝!", "별가루 더 줄까요?", "헤헤, 들켰다!", "한 번 더 눌러도 돼요"];

export type Mood = { path: string; hour: number; day: string; bud: boolean; candies: number; /** 오늘 아직 안 한 것 */ left: { title: string; at: string | null }[]; hello: boolean; /** 날씨로 할 말. 중요한 것부터 */ weather?: string[]; /** 기념일에 할 말. hello 는 당일 인사 */ party?: { hello: string | null; lines: string[] } };
const hi = (h: number) => (h < 5 ? "아직 안 자요?" : h < 11 ? "좋은 아침!" : h < 18 ? "안녕하세요!" : "좋은 저녁!");
/** 지금 할 만한 말들. hello = 오늘 처음 만남 */
export function linesFor(m: Mood): string[] {
  if (m.bud) return ["별사탕을 먹으면 피어날 것 같아요!"];
  const time = TIME.reduce((a, t) => (m.hour >= t[0] ? t : a))[1];
  const { hello, lines: special } = m.party ?? { hello: null, lines: [] };
  const wx = m.weather ?? [];
  if (m.hello && wx.length) return [`${hello ?? hi(m.hour)} ${wx[0]}`]; // 하루 첫인사에는 날씨부터
  if (m.hello) return hello ? special : time;
  const mine = m.left.slice(0, 2).map((p) => (p.at ? `${timeLabel(p.at)}, ${p.title} 잊지 마요!` : `${p.title}, 같이 해 볼까요?`));
  if (m.candies > 0) mine.push("혹시 별사탕… 제 거 맞죠?");
  const place = PLACE.find(([re]) => re.test(m.path))?.[1] ?? [];
  return [...place, ...place, ...wx, ...wx, ...mine, ...time, ...special, ...special, ...ANY];
}
/** 요즘 한 말은 빼고 하나 */
export function pickLine(lines: string[], said: string[], dice: number) {
  const fresh = lines.filter((l) => !said.includes(l));
  const from = fresh.length ? fresh : lines;
  return from[Math.floor(dice * from.length) % from.length];
}

// 얼마나 자주, 오늘 몇 번 왔는지 (이 기기에만)
const KEY = "pairy-fairy-visit";
const LOG = "pairy-fairy-log";
export const CALL = "pairy-fairy-call";
const watchers = new Set<() => void>();
let pace: Pace | null = null;
export const visitPace = (): Pace => {
  if (pace === null)
    try {
      const v = localStorage.getItem(KEY);
      pace = v === "off" || v === "once" ? v : "some";
    } catch {
      pace = "some";
    }
  return pace;
};
/** 안 오게 했다가 다시 부르면 바로 한 번 날아옴 */
export function setPace(v: Pace) {
  const back = visitPace() === "off" && v !== "off";
  pace = v;
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* 이번만 */
  }
  watchers.forEach((f) => f());
  if (back) setTimeout(() => dispatchEvent(new Event(CALL)), 60);
}
const watch = (f: () => void) => {
  watchers.add(f);
  return () => watchers.delete(f);
};
export const usePace = () => useSyncExternalStore(watch, visitPace, () => "some" as Pace);

let kept: Log | null = null; // 저장이 막힌 브라우저에서도 이번에는 기억
export function readLog(): Log | null {
  try {
    const v = JSON.parse(localStorage.getItem(LOG) ?? "null") as Log | null;
    if (v && typeof v.at === "number") return v;
  } catch {
    /* 아래로 */
  }
  return kept;
}
const save = (v: Log) => {
  kept = v;
  try {
    localStorage.setItem(LOG, JSON.stringify(v));
  } catch {
    /* 이번만 */
  }
};
export const noteVisit = (day: string, now: number) => {
  const l = readLog();
  save(l?.day === day ? { ...l, count: l.count + 1, at: now } : { day, count: 1, sent: 0, at: now });
};
export const noteSent = () => {
  const l = readLog();
  if (l) save({ ...l, sent: l.sent + 1 });
};
