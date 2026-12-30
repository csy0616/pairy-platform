"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { makeCanvas } from "@/lib/image";

function cameraMessage(e: unknown) {
  const name = (e as { name?: string })?.name ?? "";
  if (name === "NotAllowedError") return "카메라 권한이 꺼져 있어요. 브라우저나 폰 설정에서 카메라를 허용해 주세요.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "쓸 수 있는 카메라가 없어요.";
  if (name === "NotReadableError") return "다른 앱이 카메라를 쓰고 있어요. 닫고 다시 시도해 주세요.";
  return "카메라를 열지 못했어요.";
}

/** 또렷한 정도: 작게 줄인 그림에서 옆 점과의 차이 */
function sharpness(c: HTMLCanvasElement) {
  const [s, g] = makeCanvas(240, (240 * c.height) / c.width);
  g.drawImage(c, 0, 0, s.width, s.height);
  const d = g.getImageData(0, 0, s.width, s.height).data;
  let sum = 0;
  for (let i = 8; i < d.length - 8; i += 4) sum += (d[i + 1] * 2 - d[i - 3] - d[i + 5]) ** 2;
  return sum;
}

/** 카메라 켜기 · 앞뒤 바꾸기 · 한 장 찍기. 화면을 나가면 카메라를 끔 */
export function useCamera() {
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let alive = true;
    const el = video.current;
    const media = navigator.mediaDevices;
    (media ? media.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } } }) : Promise.reject(new Error("no camera")))
      .then(async (s) => {
        if (!alive) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (!el) return;
        el.srcObject = s;
        await el.play();
        if (alive) {
          setError(null);
          setReady(true);
        }
      })
      .catch((e) => alive && setError(cameraMessage(e)));
    return () => {
      alive = false;
      stream?.getTracks().forEach((t) => t.stop());
      if (el) el.srcObject = null;
    };
  }, [facing, attempt]);

  const mirrored = facing === "user";

  /** 지금 화면을 aspect(가로÷세로) 비율로 잘라 가로 width 로. 앞 카메라는 보이는 대로 좌우를 뒤집음 */
  const grab = useCallback(
    (aspect: number, width: number) => {
      const v = video.current;
      if (!v?.videoWidth) return null;
      const [c, g] = makeCanvas(width, width / aspect);
      const s = Math.max(c.width / v.videoWidth, c.height / v.videoHeight);
      const sw = c.width / s;
      const sh = c.height / s;
      if (mirrored) {
        g.translate(c.width, 0);
        g.scale(-1, 1);
      }
      g.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height);
      g.setTransform(1, 0, 0, 1, 0, 0); // 뒤집기를 남겨 두면 나중에 그리는 속눈썹이 반대쪽에 그려짐
      return c;
    },
    [mirrored],
  );

  /** 짧은 사이에 여러 장을 찍어 가장 덜 흔들린 것. 움직이면서 찍어도 손과 머리카락이 덜 번짐 */
  const grabSharp = useCallback(
    async (aspect: number, width: number) => {
      let best: HTMLCanvasElement | null = null;
      let top = -1;
      for (let i = 0; i < 4; i++) {
        if (i) await new Promise((r) => setTimeout(r, 34));
        const c = grab(aspect, width);
        if (!c) continue;
        const s = sharpness(c);
        if (s > top) [best, top] = [c, s];
      }
      return best;
    },
    [grab],
  );

  const flip = () => {
    setReady(false);
    setFacing((f) => (f === "user" ? "environment" : "user"));
  };
  const retry = () => {
    setReady(false);
    setError(null);
    setAttempt((n) => n + 1);
  };
  return { video, ready, error, mirrored, flip, retry, grab, grabSharp };
}
export type Camera = ReturnType<typeof useCamera>;
