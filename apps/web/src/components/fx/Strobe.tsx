"use client";

// 사진 부스 빛: 찍는 동안 주변이 어두워지고 양옆 조명판이 켜짐. 셔터 순간엔 화면 전체가 스트로보가 됨
//   앞 카메라로 찍을 때는 화면 빛이 실제로 얼굴을 비추므로, 하얗게 켠 다음에 찍음

import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { vibrate } from "@/lib/device";
import { reducedMotion, sfx, sleep } from "@/lib/sfx";

type Phase = "off" | "pre" | "burst" | "decay";

export function useStrobe() {
  const [phase, setPhase] = useState<Phase>("off");
  const fire = useCallback(async <T,>(grab: () => T): Promise<T> => {
    if (reducedMotion()) {
      // 번쩍임에 민감하면 소리와 진동만
      sfx.shutter();
      vibrate(40);
      return grab();
    }
    setPhase("pre"); // 노출을 재는 약한 예비 발광
    await sleep(150);
    setPhase("burst");
    await sleep(130);
    const shot = grab();
    sfx.shutter();
    vibrate(40);
    setPhase("decay");
    sfx.charge();
    setTimeout(() => setPhase("off"), 760);
    return shot;
  }, []);
  const strobe = phase === "off" || typeof document === "undefined" ? null : createPortal(<div aria-hidden className={`strobe strobe-${phase}`} />, document.body);
  return { fire, strobe };
}

/** 카메라를 감싸는 부스 조명. on 이면 불이 켜짐 */
export function BoothLights({ on }: { on: boolean }) {
  return (
    <>
      <div aria-hidden className="booth-room" data-on={on || undefined} />
      <div aria-hidden className="booth-lamps" data-on={on || undefined}>
        <i />
        <i />
        <i />
      </div>
    </>
  );
}

/** 부스 화면 아래에 뜨는 숫자: 눈금이 한 바퀴 도는 동안 한 셈 */
export function BoothCount({ n }: { n: number }) {
  return (
    <span aria-live="assertive" className="absolute inset-0 flex items-center justify-center">
      <span key={n} className="booth-count">
        <svg viewBox="0 0 120 120" aria-hidden>
          <circle cx="60" cy="60" r="52" />
          <circle cx="60" cy="60" r="52" pathLength="1" />
        </svg>
        <b>{n}</b>
      </span>
    </span>
  );
}
