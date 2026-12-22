"use client";

// 학생증 · 포카에 넣을 사진을 증명사진 · 스티커사진 카메라에서 찍어 오기
//   만들던 카드는 메모리에만 두고 갔다가, 돌아오면 찍은 사진과 함께 이어서 만듦

export const SHOT_FOR = {
  "id-card": { path: "/booth/pocha/id-card", name: "학생증" },
  pocha: { path: "/booth/pocha", name: "포카" },
} as const;
export type ShotFor = keyof typeof SHOT_FOR;
export const shotFor = (v: string | null): ShotFor | null => (v && v in SHOT_FOR ? (v as ShotFor) : null);

let kept: { to: ShotFor; state: unknown; shot: HTMLCanvasElement | null } | null = null;

export const leaveForShot = (to: ShotFor, state: unknown) => {
  kept = { to, state, shot: null };
};
/** 찍은 사진 넘기기. true = 만들던 화면이 바로 앞 기록에 있어서 뒤로 가면 됨 */
export const giveShot = (to: ShotFor, shot: HTMLCanvasElement) => {
  const same = kept?.to === to;
  kept = { to, state: same ? kept?.state : null, shot };
  return same;
};
export function takeShot<T>(to: ShotFor) {
  if (kept?.to !== to) return null;
  const { state, shot } = kept;
  kept = null;
  return { state: state as T | null, shot };
}
