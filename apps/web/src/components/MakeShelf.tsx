"use client";

// 홈의 만들기: 도트 천 위에 늘어놓은 물건. 가리키는 물건이 들썩이고 액정에 이름이 뜸
//   마우스는 올리기만 해도, 손가락은 대거나 옆으로 문지르면 골라짐. 떼면 그 화면으로

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { vibrate } from "@/lib/device";
import { reducedMotion } from "@/lib/sfx";
import { cx } from "@/components/ui";

/** 물건마다 자리 · 크기 · 기울기를 손으로 맞춤 (폭 390 기준, 좁은 폰에서는 오른쪽이 살짝 잘림) */
const MAKE = [
  { href: "/booth", label: "스티커사진", say: "친구와 네 컷", img: "/stickers/pinkdigicam.webp", w: 196, turn: "-9deg", x: 6, y: 120, z: 3, gap: -26, tag: "-4deg", shift: "-34px" },
  { href: "/booth/pocha/id-card", label: "학생증", say: "학교와 꾸민 카드", img: "/cards/school-kr.webp", w: 206, turn: "8deg", x: "48%", y: 110, z: 2, gap: 6, tag: "5deg", shift: "26px" },
  { href: "/booth/pocha", label: "포카", say: "내 사진 한 장", img: "/frames/cubic_t.webp", w: 104, turn: "-7deg", x: 28, y: 284, z: 2, gap: -12, tag: "3deg", shift: "0" },
  { href: "/booth/id", label: "증명사진", say: "배경 바꿔 인화", img: "/icons/idphotos.webp", w: 100, turn: "5deg", x: "36%", y: 300, z: 1, gap: -8, tag: "-3deg", shift: "0" },
  { href: "/binder", label: "바인더", say: "모은 카드 보기", img: "/stickers/holofolder.webp", w: 148, turn: "-6deg", x: "61%", y: 262, z: 3, gap: -8, tag: "2deg", shift: "6px" },
];
const under = (e: React.PointerEvent) => {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-make]");
  return el ? Number(el.dataset.make) : null;
};

export function MakeShelf() {
  const router = useRouter();
  const [on, setOn] = useState<number | null>(null);
  const [down, setDown] = useState(false);
  const [picked, setPicked] = useState<number | null>(null); // 눌러서 들어가는 중
  const from = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const point = (i: number | null, touch: boolean) => {
    if (i === on) return;
    setOn(i);
    if (i !== null && touch) vibrate(8);
  };
  const open = (i: number) => {
    if (picked !== null) return;
    setOn(i);
    setPicked(i);
    // 튀어 오르는 걸 보고 넘어가게 아주 잠깐
    timer.current = setTimeout(
      () => {
        router.push(MAKE[i].href);
        setPicked(null);
        setOn(null);
      },
      reducedMotion() ? 0 : 230,
    );
  };
  const now = on === null ? null : MAKE[on];

  return (
    <section
      aria-labelledby="make"
      className="shelf dots-soft relative -mx-5 mt-11 h-[468px] touch-pan-y overflow-hidden select-none"
      data-on={on !== null || undefined}
      onPointerDown={(e) => {
        if (e.button) return;
        const i = under(e);
        from.current = i;
        setDown(i !== null);
        if (i === null) return;
        setOn(i);
        vibrate(8);
      }}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" || from.current !== null) point(under(e), from.current !== null);
      }}
      onPointerUp={(e) => {
        const i = under(e);
        // 문질러서 다른 물건에서 뗌. 같은 물건이면 링크의 click 이 처리
        if (from.current !== null && i !== null && i !== from.current) open(i);
        else if (i === null) setOn(null);
        from.current = null;
        setDown(false);
      }}
      onPointerCancel={() => {
        // 위아래로 넘기기 시작하면 고르던 것을 놓음
        from.current = null;
        setDown(false);
        setOn(null);
      }}
      onPointerLeave={() => from.current === null && picked === null && setOn(null)}
    >
      <h2 id="make" className="sr-only">
        만들기
      </h2>
      <div aria-hidden className="shelf-lcd absolute inset-x-5 top-5 flex h-[58px] items-center justify-between gap-3 px-4 font-(family-name:--font-pixel) leading-none">
        <span key={now?.label ?? "-"} className="shelf-word text-[24px]">
          {now ? now.label : "만들기"}
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <span className="truncate">{now ? now.say : "물건을 눌러요"}</span>
          <i className="shelf-cursor" />
        </span>
      </div>
      {MAKE.map((m, i) => (
        <Link
          key={m.href}
          href={m.href}
          draggable={false}
          data-make={i}
          className={cx("shelf-item absolute flex flex-col items-center outline-none", on === i && "is-on", on === i && down && "is-down", picked === i && "is-picked")}
          style={{ left: m.x, top: m.y, zIndex: on === i ? 9 : m.z }}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOn(i)}
          onBlur={() => picked === null && setOn(null)}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return; // 새 탭으로 열기
            e.preventDefault();
            open(i);
          }}
        >
          <span className="shelf-thing block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.img} alt="" draggable={false} className="max-w-none drop-shadow-[0_8px_8px_rgb(40_16_28/0.3)]" style={{ width: m.w, rotate: m.turn }} />
          </span>
          <span className="shelf-tag relative z-10 px-2 py-1 text-[13px] leading-none font-semibold shadow-[0_1px_2px_rgb(40_16_28/0.35)]" style={{ marginTop: m.gap, rotate: m.tag, translate: m.shift }}>
            {m.label}
          </span>
        </Link>
      ))}
    </section>
  );
}
