// 웹 · 서버 · (나중에) 모바일 앱이 같이 쓰는 규칙 값
// DB 제약(supabase/migrations)과 키링 펌웨어 값에 맞춰 둔 것이라, 바꿀 때는 그쪽도 같이 바꿔야 합니다.

import type { AlertStatus, RecipientStatus, Sensitivity } from "./types";

/** safety_settings.wait_seconds 허용 범위 (DB CHECK 5~60) */
export const WAIT_SECONDS = { min: 5, max: 60, default: 10 } as const;

/** 팸 인원 (DB CHECK 2~30) */
export const FAM_SIZE = { min: 2, max: 30, default: 20 } as const;

/** 팸 인원을 줄일 수 있는 가장 작은 값: 지금 멤버 수보다 적게는 안 됨 */
export const minFamSize = (memberCount: number) => Math.min(FAM_SIZE.max, Math.max(FAM_SIZE.min, memberCount));

/** 앱이 꺼져 끝나지 못한 카운트다운을 자동 전송하기까지 더 기다리는 시간 (flush_expired_countdowns) */
export const AUTO_SEND_GRACE_SECONDS = 30;

/** 민감도별 키링 충격 기준 (g). 펌웨어가 device_report 응답으로 받아 씀 */
export const IMPACT_G_BY_SENSITIVITY: Record<Sensitivity, number> = {
  low: 2.5,
  normal: 2.0,
  high: 1.6,
};

/**
 * 낙상 알림 상태 전이 (emergency_alerts.status)
 *   countdown ─취소─▶ cancelled
 *   countdown ─즉시 요청 / 시간 초과 / 자동─▶ sent ─종료─▶ resolved
 */
const ALERT_TRANSITIONS: Record<AlertStatus, readonly AlertStatus[]> = {
  countdown: ["cancelled", "sent"],
  sent: ["resolved"],
  cancelled: [],
  resolved: [],
};

export function canTransition(from: AlertStatus, to: AlertStatus): boolean {
  return ALERT_TRANSITIONS[from].includes(to);
}

/** 알림이 아직 진행 중인지 (팸 화면의 "지금 위험한 멤버") */
export function isAlertActive(status: AlertStatus): boolean {
  return status === "countdown" || status === "sent";
}

/** 받는 사람 응답은 앞으로만 진행 (DB response_rank와 같음) */
const RESPONSE_RANK: Record<RecipientStatus, number> = {
  delivered: 0,
  seen: 1,
  calling: 2,
  on_the_way: 3,
};

export function responseRank(status: RecipientStatus): number {
  return RESPONSE_RANK[status];
}

/** 응답을 바꿀 수 있는지: 더 앞선 단계로만 (seen으로 되돌아가지 않음) */
export function canRespond(current: RecipientStatus, next: Exclude<RecipientStatus, "delivered">): boolean {
  return responseRank(next) >= responseRank(current);
}

/** 카운트다운 남은 초 (0 아래로 내려가지 않음) */
export function countdownLeft(startedAt: string | Date, countdownSeconds: number, now: Date = new Date()): number {
  const started = typeof startedAt === "string" ? new Date(startedAt) : startedAt;
  const leftMs = started.getTime() + countdownSeconds * 1000 - now.getTime();
  return Math.max(0, Math.ceil(leftMs / 1000));
}
