// 키링이 매달려 흔들리는 움직임. 화면과 상관없는 계산만 둠 (테스트: keyring-motion.test.ts)

export type Swing = {
  /** 좌우 기울기(라디안)와 빠르기. 고리를 중심으로 도는 진자 */
  roll: number;
  rollV: number;
  /** 몸통이 도는 각도(도)와 빠르기 */
  yaw: number;
  yawV: number;
};
export const MAX_YAW = 28;
export const rest = (): Swing => ({ roll: 0, rollV: 0, yaw: 0, yawV: 0 });

/** 가만히 둬도 바람에 살랑이는 만큼 */
export const breeze = (t: number) => ({ roll: 0.03 * Math.sin(t * 2.3) + 0.012 * Math.sin(t * 3.7 + 1), yaw: 13 * Math.sin(t * 1.05) + 5 * Math.sin(t * 0.63 + 2) });

/** dt 초만큼 진행. hold 가 있으면 손가락이 잡은 자리로 따라감 */
export function step(s: Swing, t: number, dt: number, hold: { roll: number; yaw: number } | null) {
  const air = breeze(t);
  // 탭을 오래 떠났다 와도 튀지 않게 잘게 나눠 계산
  const n = Math.max(1, Math.ceil(Math.min(dt, 0.1) / 0.008));
  const h = Math.min(dt, 0.1) / n;
  for (let i = 0; i < n; i++) {
    const r = hold?.roll ?? air.roll;
    const y = hold?.yaw ?? air.yaw;
    s.rollV += ((r - s.roll) * (hold ? 190 : 34) - s.rollV * (hold ? 20 : 1.15)) * h;
    s.roll += s.rollV * h;
    s.yawV += ((y - s.yaw) * (hold ? 150 : 15) - s.yawV * (hold ? 18 : 1.9)) * h;
    s.yaw += s.yawV * h;
    // 끝까지 돌면 부딪혀 되돌아옴
    if (Math.abs(s.yaw) > MAX_YAW) {
      s.yaw = Math.sign(s.yaw) * MAX_YAW;
      if (s.yaw * s.yawV > 0) s.yawV *= -0.35;
    }
    s.roll = Math.max(-0.5, Math.min(0.5, s.roll));
  }
}
/** 톡 건드림. dir 은 -1 왼쪽, 1 오른쪽 */
export const nudge = (s: Swing, dir: number, power = 1) => {
  s.rollV += dir * 1.05 * power;
  s.yawV += dir * 95 * power;
};
/** 날개 폭 (1 이면 다 편 것). 가끔 파닥이고 평소에는 숨 쉬듯 */
export function wingSpread(t: number, flutter: number) {
  const calm = 0.965 + 0.035 * Math.sin(t * 1.9);
  return calm - 0.3 * flutter * (0.5 - 0.5 * Math.cos(t * 24));
}
