"use client";

// 시작 화면 · 랜딩의 첫 그림: 앱에서 실제로 만드는 것들을 늘어놓음

import { MemoView, SlipView } from "@/components/paper/PaperCanvas";
import type { DaySlip } from "@/lib/receipt-draw";

const SLIP: DaySlip = {
  date: "2026.12.22", meta: "PAIRY", rows: [["걸음", "8,020보"], ["맞대기", "3번"], ["새 친구", "1명"]], points: [], rate: 100, total: 9120, code: "PAIRY09120", cells: [],
};
const img = "absolute max-w-none";

export function Collage() {
  return (
    <div role="img" aria-label="Pairy에서 만든 영수증, 계산기, 달력과 스티커" className="relative aspect-[1/0.98] w-full">
      <div className="absolute" style={{ left: "47%", top: "1%", rotate: "5deg" }}>
        <MemoView memo={{ style: "dayzoom", tint: "pink", title: "12.25", text: "지우랑\n성수!!" }} width="min(47vw, 202px)" />
      </div>
      <div className="absolute" style={{ left: "3%", top: "3%", rotate: "-6deg" }}>
        <SlipView slip={SLIP} form="receipt" tint="white" width="min(45vw, 194px)" />
      </div>
      <div className="absolute" style={{ left: "50%", top: "38%", rotate: "-7deg" }}>
        <MemoView memo={{ style: "calculator", tint: "pink", title: "너 + 나", text: "= 페어리" }} width="min(38vw, 164px)" />
      </div>
      {/* eslint-disable @next/next/no-img-element */}
      <img src="/stickers/silverdigicam.webp" alt="" className={img} style={{ width: "26%", left: "24%", top: "71%", rotate: "-12deg", filter: "drop-shadow(0 6px 10px rgb(40 16 28 / 0.25))" }} />
      <img src="/stickers/earphones.webp" alt="" className={img} style={{ width: "27%", left: "0%", top: "66%", rotate: "18deg" }} />
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}
