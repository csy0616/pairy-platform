"use client";

// 색 고르기: 자주 쓰는 색 · 무지개처럼 이어지는 색 · 아무 색이나 고르는 팔레트 · 고른 색들을 이어 쓰기

import { useRef, useState } from "react";
import { DECO_COLORS } from "@/lib/booth/deco";
import { MIXES, MIX_MAX, colorsOf, isMix, mix, padColor } from "@/lib/booth/color";
import { cx } from "@/components/ui";

const stripes = (color: string) => {
  const c = colorsOf(color);
  return `conic-gradient(${[...c, c[0]].join(",")})`;
};
const HUES = "linear-gradient(90deg,#f00,#ff0 16.67%,#0f0 33.33%,#0ff 50%,#00f 66.67%,#f0f 83.33%,#f00)";

export function ColorDots({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const own = isMix(value) && !MIXES.some((m) => m.color === value);
  const [open, setOpen] = useState(own);
  const [chain, setChain] = useState<string[]>(own ? colorsOf(value) : []);
  const [one, setOne] = useState(isMix(value) ? DECO_COLORS[0] : value); // 팔레트에서 마지막으로 고른 색 하나
  const pick = (c: string) => {
    setOne(c);
    onChange(c);
  };
  const link = (list: string[]) => {
    setChain(list);
    if (list.length) onChange(list.length > 1 ? mix(list) : list[0]);
  };
  return (
    <div>
      <div className="flex flex-wrap gap-3 p-1">
        {DECO_COLORS.map((c) => (
          <button key={c} aria-label={`색 ${c}`} aria-pressed={value === c} onClick={() => pick(c)} className={cx("bead size-9", value === c && "is-on")} style={{ background: c }} />
        ))}
        {MIXES.map((m) => (
          <button key={m.label} aria-label={m.label} aria-pressed={value === m.color} onClick={() => onChange(m.color)} className={cx("bead size-9", value === m.color && "is-on")} style={{ background: stripes(m.color) }} />
        ))}
        <button aria-expanded={open} onClick={() => setOpen(!open)} className={cx("key-sm h-9 px-3 text-[13px] font-semibold", open ? "key key-on key-down" : "key")}>
          모든 색
        </button>
      </div>
      {open && (
        <div className="mt-3 space-y-3">
          <Pad value={one} onPick={pick} />
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold">색 이어 쓰기</span>
              <span className="text-[12px] text-sub">고른 순서대로 색이 이어져요</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2.5 p-1">
              {chain.map((c, i) => (
                <button key={i} aria-label={`${i + 1}번째 색 빼기`} onClick={() => link(chain.filter((_, k) => k !== i))} className="bead relative size-9" style={{ background: c }}>
                  <span aria-hidden className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-[#1f1a22] text-[11px] leading-none text-[#fff]">
                    ×
                  </span>
                </button>
              ))}
              <button onClick={() => link([...chain, one])} disabled={chain.length >= MIX_MAX} className="key key-sm flex h-9 items-center gap-1.5 px-2.5 text-[13px] font-semibold disabled:opacity-40">
                <i className="size-4 rounded-full ring-1 ring-ink/20" style={{ background: one }} />
                {chain.length ? "이 색도 잇기" : "이 색부터 잇기"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** 가로는 색, 세로는 밝기. 손가락으로 문지르면 바로 바뀜 */
function Pad({ value, onPick }: { value: string; onPick: (c: string) => void }) {
  const [at, setAt] = useState<{ x: number; y: number }>(() => locate(value));
  const down = useRef(false);
  const to = (x: number, y: number) => {
    const p = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
    setAt(p);
    onPick(padColor(p.x, p.y));
  };
  const point = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    to((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  return (
    <div className="relative">
      <div
        aria-hidden
        className="relative h-28 touch-none overflow-hidden rounded-[6px] ring-1 ring-ink/15"
        style={{ background: `linear-gradient(#fff,rgb(255 255 255/0) 50%,rgb(0 0 0/0) 50%,#000),${HUES}` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          down.current = true;
          point(e);
        }}
        onPointerMove={(e) => down.current && point(e)}
        onPointerUp={() => (down.current = false)}
        onPointerCancel={() => (down.current = false)}
      >
        <i className="pointer-events-none absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#fff] shadow-[0_1px_4px_rgb(0_0_0/0.45)]" style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%`, background: value }} />
      </div>
      {/* 화면 낭독기와 키보드용 */}
      <input type="range" aria-label="색상" className="sr-only" min={0} max={100} value={Math.round(at.x * 100)} onChange={(e) => to(Number(e.target.value) / 100, at.y)} />
      <input type="range" aria-label="어둡기" className="sr-only" min={0} max={100} value={Math.round(at.y * 100)} onChange={(e) => to(at.x, Number(e.target.value) / 100)} />
    </div>
  );
}
/** 색이 팔레트 어디쯤인지 */
function locate(hex: string) {
  const v = parseInt(colorsOf(hex)[0].slice(1), 16);
  const [r, g, b] = [v >> 16, (v >> 8) & 255, v & 255].map((c) => c / 255);
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = hi - lo;
  const h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { x: h / 6, y: 1 - (hi + lo) / 2 };
}
