"use client";

// 시작 화면 · 랜딩의 첫 그림: 앱에서 실제로 만드는 것들을 늘어놓음
//   처음 열 때 가운데에 겹쳐 있던 것들이 스르륵 펼쳐지며 제자리에 놓임

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/sfx";
import { MemoView, SlipView } from "@/components/paper/PaperCanvas";
import type { DaySlip } from "@/lib/receipt-draw";

const SLIP: DaySlip = {
  date: "2026.12.22", meta: "PAIRY", rows: [["걸음", "8,020보"], ["맞대기", "3번"], ["새 친구", "1명"]], points: [], rate: 100, total: 9120, code: "PAIRY09120", cells: [],
};
const img = "collage-item absolute max-w-none";

/** 펼쳐지기 전에 더 기울어 있던 만큼. 놓인 순서와 같음 */
const TILT = [9, -8, 5, -14, 18];
const LAND = 1250;

function spread(root: HTMLElement) {
  const box = root.getBoundingClientRect();
  return [...root.querySelectorAll<HTMLElement>(".collage-item")].flatMap((el, i) => {
    const base = parseFloat(el.style.rotate) || 0;
    // 기울기와 상관없는 제 크기로 가운데까지의 거리를 잼. 한 점에 다 모으지는 않음
    const cx = (box.width / 2 - (el.offsetLeft + el.offsetWidth / 2)) * 0.8;
    const cy = (box.height / 2 - (el.offsetTop + el.offsetHeight / 2)) * 0.8;
    const when = { delay: 90 + i * 30, fill: "backwards" } as const;
    return [
      el.animate({ opacity: [0, 1] }, { duration: 300, easing: "ease-out", fill: "backwards" }),
      el.animate({ translate: [`${cx}px ${cy}px`, "0px 0px"], scale: [0.9, 1] }, { ...when, duration: LAND, easing: "cubic-bezier(0.42, 0, 0.14, 1.06)" }),
      // 종이는 자리에 놓이고도 조금 더 돌다 멈춤
      el.animate({ rotate: [`${base + TILT[i]}deg`, `${base}deg`] }, { ...when, duration: LAND + 250, easing: "cubic-bezier(0.4, 0, 0.2, 1.12)" }),
    ];
  });
}
/** 화면마다 앱을 켜고 처음 한 번만 */
const played = new Set<string>();

export function Collage({ scene }: { /** 어느 화면인지 */ scene: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const show = () => el.classList.add("is-ready");
    if (played.has(scene) || reducedMotion()) return show();
    let moves: Animation[] = [];
    const began = performance.now();
    // 종이와 사진이 다 그려진 뒤에 시작. 늦으면 있는 것만으로
    const wait = setInterval(() => {
      const drawn = [...el.querySelectorAll("canvas")].every((c) => c.width > 1) && [...el.querySelectorAll("img")].every((m) => m.complete);
      if (!drawn && performance.now() - began < 2200) return;
      clearInterval(wait);
      played.add(scene);
      moves = spread(el);
      show();
    }, 50);
    return () => {
      clearInterval(wait);
      moves.forEach((m) => m.cancel());
    };
  }, [scene]);
  return (
    <div ref={root} role="img" aria-label="Pairy에서 만든 영수증, 계산기, 달력과 스티커" className="collage relative aspect-[1/0.98] w-full">
      <div className="collage-item absolute" style={{ left: "47%", top: "1%", rotate: "5deg" }}>
        <MemoView memo={{ style: "dayzoom", tint: "pink", title: "12.25", text: "지우랑\n성수!!" }} width="min(47vw, 202px)" />
      </div>
      <div className="collage-item absolute" style={{ left: "3%", top: "3%", rotate: "-6deg" }}>
        <SlipView slip={SLIP} form="receipt" tint="white" width="min(45vw, 194px)" />
      </div>
      <div className="collage-item absolute" style={{ left: "50%", top: "38%", rotate: "-7deg" }}>
        <MemoView memo={{ style: "calculator", tint: "pink", title: "너 + 나", text: "= 페어리" }} width="min(38vw, 164px)" />
      </div>
      {/* eslint-disable @next/next/no-img-element */}
      <img src="/stickers/silverdigicam.webp" alt="" className={img} style={{ width: "26%", left: "24%", top: "71%", rotate: "-12deg", filter: "drop-shadow(0 6px 10px rgb(40 16 28 / 0.25))" }} />
      <img src="/stickers/earphones.webp" alt="" className={img} style={{ width: "27%", left: "0%", top: "66%", rotate: "18deg" }} />
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}
