"use client";

// 스티커 · 글자 · 사진을 올려놓고 옮기는 판 (포토부스 · 영수증 · 그룹 스티커북이 같이 씀)
//   한 손가락: 옮기기 / 두 손가락: 돌리기 · 크기 / 모서리 손잡이: 마우스로 돌리기 · 크기
//   키보드: 화살표 옮기기, [ ] 돌리기, + - 크기, Delete 지우기

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { colorsOf, isMix, letterColors, letters } from "@/lib/booth/color";
import { fontInfo, loadFont } from "@/lib/booth/fonts";
import { clamp, smallest, strokePath, type DecoContent, type PenStroke, type Placement } from "@/lib/booth/deco";
import { DOODLES, doodleLine } from "@/lib/booth/doodles";
import { GLITTER_EM, GLITTER_TILE, MIX_SPAN, TEXT_PAPER, letterFill, lineTilt, textInk, textLine, type InkId } from "@/lib/booth/ink";
import { stickerLabel, stickerUrl } from "@/lib/stickers";
import { InkPath } from "./Ink";
import { IconClose } from "@/components/icons";
import { cx } from "@/components/ui";

type Item = Placement & { id: string };
type Props<T extends Item> = {
  items: T[];
  aspect: number;
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** 움직이는 동안 계속 불림. done = 손을 뗌 (서버 저장은 이때) */
  onMove: (id: string, p: Placement, done: boolean) => void;
  onRemove: (id: string) => void;
  render: (item: T) => ReactNode;
  label: (item: T) => string;
  /** 내가 움직일 수 있는 것만 (기본: 전부) */
  canMove?: (item: T) => boolean;
  canRemove?: (item: T) => boolean;
  strokes?: PenStroke[];
  /** 펜을 쓰는 중이면 판 전체가 그림판이 됨 */
  pen?: { color: string; width: number; ink?: InkId; onStroke: (s: PenStroke) => void } | null;
  background?: ReactNode;
  className?: string;
  /** 옮기지 않고 누르기만 했을 때. at = 붙인 것 안에서 누른 자리 (0~1). 키보드 Enter 면 null. again = 이미 고른 것을 또 누름 */
  onTap?: (item: T, at: { x: number; y: number } | null, again: boolean) => void;
  /** 가운데 · 다른 것과 나란한 자리에 착 붙고 맞춤선을 보여 줌 */
  snap?: boolean;
  /** 이 칸 안에서만 보이고 움직임 (판 크기의 0~1). 없으면 판 전체 */
  within?: (cut?: number) => { x: number; y: number; w: number; h: number } | null;
  /** 판 밖으로 나간 것도 보여 줌 (책상 위의 다이어리) */
  spill?: boolean;
};
const SLOP = 6; // 이만큼(px) 움직이기 전에는 누른 것으로 봄. 손가락이 살짝 흔들려도 눌리게

/** 누른 자리에서 맨 위에 보이는 것. 고른 것의 테두리는 뚫고 봄 */
const topAt = (e: React.PointerEvent) => {
  const el = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest<HTMLElement>("[data-item]")).find((x) => x && e.currentTarget.closest("[data-board]")?.contains(x));
  return el ?? null;
};
const place = ({ x, y, size, rotation }: Placement): Placement => ({ x, y, size, rotation });

export function DecoBoard<T extends Item>({
  items, aspect, selected, onSelect, onMove, onRemove, render, label, canMove = () => true, canRemove = canMove, strokes = [], pen, background, className, onTap, snap = false, spill = false, within = () => null,
}: Props<T>) {
  const board = useRef<HTMLDivElement>(null);
  const clip = useId();
  const again = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ id: string; from: Placement; now: Placement; mode: "move" | "handle"; moved: boolean; min: number; cell: { x: number; y: number; w: number; h: number } | null } & { cx: number; cy: number; d: number; a: number } | null>(null);
  const [guide, setGuide] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });
  const drawing = useRef<PenStroke | null>(null);
  const live = useRef<SVGGElement>(null);
  const chosen = pen ? undefined : items.find((i) => i.id === selected);
  const spot = (i: T) => ({ left: `${i.x * 100}%`, top: `${i.y * 100}%`, transform: `translate(-50%,-50%) rotate(${i.rotation}deg)` });
  const draw = (i: T) => (i.flip ? <div className="-scale-x-100">{render(i)}</div> : render(i));
  const drawLive = (d: string) => live.current?.querySelectorAll("path").forEach((p) => p.setAttribute("d", d));

  const rect = () => board.current!.getBoundingClientRect();
  const cellOf = (i: object) => within("cut" in i && typeof i.cut === "number" ? i.cut : undefined);
  const limit = (p: Placement, min: number, c: ReturnType<typeof cellOf> = null): Placement => ({ x: clamp(p.x, c?.x ?? 0, c ? c.x + c.w : 1), y: clamp(p.y, c?.y ?? 0, c ? c.y + c.h : 1), size: clamp(p.size, min, 1.2), rotation: ((p.rotation % 360) + 360) % 360 });

  /** 두 손가락(또는 손잡이와 중심) 사이의 가운데 · 거리 · 각도 */
  const span = (item: Placement, mode: "move" | "handle") => {
    const r = rect();
    const p = [...pointers.current.values()];
    if (mode === "handle") {
      const ox = r.left + item.x * r.width;
      const oy = r.top + item.y * r.height;
      return { cx: 0, cy: 0, d: Math.hypot(p[0].x - ox, p[0].y - oy) || 1, a: Math.atan2(p[0].y - oy, p[0].x - ox) };
    }
    if (p.length < 2) return { cx: p[0].x, cy: p[0].y, d: 0, a: 0 };
    return { cx: (p[0].x + p[1].x) / 2, cy: (p[0].y + p[1].y) / 2, d: Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y) || 1, a: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) };
  };

  const down = (e: React.PointerEvent, item: T, mode: "move" | "handle") => {
    if (pen) return;
    e.stopPropagation();
    if (!pointers.current.size) again.current = selected === item.id;
    onSelect(item.id);
    if (!canMove(item)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const from = start.current?.id === item.id ? start.current.now : place(item); // 두 번째 손가락이 닿으면 거기서부터 다시
    start.current = { id: item.id, from, now: from, mode, min: Math.min(smallest(item), item.size), cell: cellOf(item), moved: start.current?.id === item.id && start.current.moved, ...span(from, mode) };
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = rect();
    const n = span(s.from, s.mode);
    const turning = s.mode === "handle" || pointers.current.size > 1;
    if (!s.moved && !turning && Math.hypot(n.cx - s.cx, n.cy - s.cy) < SLOP) return;
    s.now = limit({
      x: s.from.x + (n.cx - s.cx) / r.width,
      y: s.from.y + (n.cy - s.cy) / r.height,
      size: turning && s.d ? s.from.size * (n.d / s.d) : s.from.size,
      rotation: turning ? s.from.rotation + ((n.a - s.a) * 180) / Math.PI : s.from.rotation,
    }, s.min, s.cell);
    s.moved = true;
    if (snap) s.now = align(s.id, s.now, turning, r);
    onMove(s.id, s.now, false);
  };
  /** 가까우면 가운데 · 다른 것의 중심선에 맞춤. 돌릴 때는 0 · 90도에 맞춤 */
  const align = (id: string, p: Placement, turning: boolean, r: DOMRect): Placement => {
    const near = (v: number, to: number[], len: number) => to.find((t) => Math.abs(t - v) * len < 7) ?? null;
    if (turning) {
      const q = Math.round(p.rotation / 90) * 90;
      return Math.abs(p.rotation - q) < 4 ? { ...p, rotation: q % 360 } : p;
    }
    const others = items.filter((i) => i.id !== id);
    const x = near(p.x, [0.5, ...others.map((i) => i.x)], r.width);
    const y = near(p.y, [0.5, ...others.map((i) => i.y)], r.height);
    setGuide({ x, y });
    return { ...p, x: x ?? p.x, y: y ?? p.y };
  };
  /** 붙인 것 안에서 누른 자리. 돌아가 있으면 되돌려서 계산 */
  const inside = (e: React.PointerEvent, item: T) => {
    const el = e.currentTarget as HTMLElement;
    const r = rect();
    const a = (-item.rotation * Math.PI) / 180;
    const dx = e.clientX - r.left - item.x * r.width;
    const dy = e.clientY - r.top - item.y * r.height;
    const x = (dx * Math.cos(a) - dy * Math.sin(a)) / el.offsetWidth;
    return { x: (item.flip ? -x : x) + 0.5, y: (dx * Math.sin(a) + dy * Math.cos(a)) / el.offsetHeight + 0.5 };
  };
  const up = (e: React.PointerEvent, item?: T) => {
    if (!pointers.current.delete(e.pointerId)) return;
    const s = start.current;
    if (!s) return;
    if (!pointers.current.size) {
      if (snap) setGuide({ x: null, y: null });
      if (!s.moved && item && s.mode === "move" && e.type === "pointerup") {
        // 고른 것 위에 다른 것이 얹혀 있는 자리를 누르면 그 위의 것을 고름
        const top = topAt(e)?.dataset.item;
        if (again.current && top && top !== item.id) onSelect(top);
        else onTap?.(item, inside(e, item), again.current);
      }
    }
    if (pointers.current.size) start.current = { ...s, from: s.now, ...span(s.now, s.mode) };
    else {
      start.current = null;
      if (s.moved) onMove(s.id, s.now, true); // 누르기만 한 건 옮긴 게 아님
    }
  };

  const key = (e: React.KeyboardEvent, item: T) => {
    if (e.key === "Escape") return onSelect(null);
    if ((e.key === "Delete" || e.key === "Backspace") && canRemove(item)) return onRemove(item.id);
    if (e.key === "Enter" && onTap) return onTap(item, null, true);
    if (!canMove(item)) return;
    const p = place(item);
    const step = 0.02;
    const next: Record<string, Placement> = {
      ArrowLeft: { ...p, x: p.x - step },
      ArrowRight: { ...p, x: p.x + step },
      ArrowUp: { ...p, y: p.y - step },
      ArrowDown: { ...p, y: p.y + step },
      "[": { ...p, rotation: p.rotation - 10 },
      "]": { ...p, rotation: p.rotation + 10 },
      "+": { ...p, size: p.size * 1.1 },
      "=": { ...p, size: p.size * 1.1 },
      "-": { ...p, size: p.size / 1.1 },
    };
    if (!next[e.key]) return;
    e.preventDefault();
    onMove(item.id, limit(next[e.key], Math.min(smallest(item), item.size), cellOf(item)), true);
  };

  const point = (e: React.PointerEvent): [number, number] => {
    const r = rect();
    return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)];
  };
  const VH = 1000 / aspect;

  return (
    <div
      ref={board}
      data-board=""
      className={cx("relative touch-none select-none [container-type:inline-size]", !spill && "overflow-hidden", className)}
      style={{ aspectRatio: aspect }}
      onPointerDown={(e) => {
        if (!pen) return onSelect(null);
        e.currentTarget.setPointerCapture(e.pointerId);
        drawing.current = { color: pen.color, width: pen.width, ink: pen.ink, points: [point(e)] };
        drawLive(strokePath(drawing.current, 1000, VH));
      }}
      onPointerMove={(e) => {
        const s = drawing.current;
        if (!s) return;
        s.points.push(point(e));
        drawLive(strokePath(s, 1000, VH)); // 긋는 동안은 React 를 거치지 않고 바로 그림
      }}
      onPointerUp={() => {
        if (drawing.current) pen?.onStroke(drawing.current);
        drawing.current = null;
        drawLive("");
      }}
      onPointerCancel={() => {
        drawing.current = null;
        drawLive("");
      }}
    >
      {background}
      <svg viewBox={`0 0 1000 ${VH}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {strokes.map((s, i) => {
          const c = cellOf(s);
          return (
            <g key={i} clipPath={c ? `url(#${clip}-${s.cut})` : undefined}>
              {c && (
                <clipPath id={`${clip}-${s.cut}`}>
                  <rect x={c.x * 1000} y={c.y * VH} width={c.w * 1000} height={c.h * VH} />
                </clipPath>
              )}
              <InkPath d={strokePath(s, 1000, VH)} width={s.width * 1000} ink={s.ink} color={s.color} span={MIX_SPAN * 1000} />
            </g>
          );
        })}
        <g ref={live} key={pen ? `${pen.ink}${pen.color}` : ""}>
          {pen && <InkPath d="" width={pen.width * 1000} ink={pen.ink} color={pen.color} span={MIX_SPAN * 1000} />}
        </g>
      </svg>
      {items.map((item) => {
        const on = chosen === item;
        const c = cellOf(item);
        const body = (
          <div
            key={item.id}
            className={cx("absolute", pen ? "pointer-events-none" : "pointer-events-auto")}
            style={spot(item)}
          >
            <div
              role="button"
              data-item={item.id}
              tabIndex={0}
              aria-label={label(item)}
              aria-pressed={on}
              onPointerDown={(e) => down(e, item, "move")}
              onPointerMove={move}
              onPointerUp={(e) => up(e, item)}
              onPointerCancel={(e) => up(e)}
              onFocus={() => onSelect(item.id)}
              onKeyDown={(e) => key(e, item)}
              className={cx("deco-item outline-none", canMove(item) && "cursor-grab active:cursor-grabbing")}
            >
              {draw(item)}
            </div>
          </div>
        );
        if (!c) return body;
        // 컷 크기의 창을 대고, 그 안에 판과 같은 크기의 자리를 깖
        return (
          <div key={item.id} className="pointer-events-none absolute overflow-hidden" style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%`, width: `${c.w * 100}%`, height: `${c.h * 100}%` }}>
            <div className="absolute" style={{ left: `${(-c.x / c.w) * 100}%`, top: `${(-c.y / c.h) * 100}%`, width: `${100 / c.w}%`, height: `${100 / c.h}%` }}>{body}</div>
          </div>
        );
      })}
      {/* 고른 것의 테두리와 손잡이. 붙인 것의 앞뒤 순서는 그대로 두고 이것만 맨 위에. 밑에 깔린 것도 테두리 안을 끌면 옮겨짐 */}
      {chosen && (
        <div className="absolute z-20" style={spot(chosen)}>
          <div
            aria-hidden
            data-frame=""
            onPointerDown={(e) => down(e, chosen, "move")}
            onPointerMove={move}
            onPointerUp={(e) => up(e, chosen)}
            onPointerCancel={(e) => up(e)}
            className={cx("touch-none rounded-[6px] ring-2 ring-(--t-accent) ring-offset-2 ring-offset-transparent", canMove(chosen) && "cursor-grab active:cursor-grabbing")}
          >
            <div className="invisible">{draw(chosen)}</div>
          </div>
          {canRemove(chosen) && (
            <button
              aria-label="지우기"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onRemove(chosen.id)}
              className="deco-grip -top-[22px] -left-[22px] [--grip:#1f1a22]"
            >
              <IconClose size={16} />
            </button>
          )}
          {canMove(chosen) && (
            <span
              aria-hidden
              onPointerDown={(e) => down(e, chosen, "handle")}
              onPointerMove={move}
              onPointerUp={(e) => up(e)}
              onPointerCancel={(e) => up(e)}
              className="deco-grip -right-[22px] -bottom-[22px] cursor-nwse-resize text-[16px] [--grip:var(--t-accent)]"
            >
              ⤡
            </span>
          )}
        </div>
      )}
      {guide.x !== null && <i aria-hidden className="pointer-events-none absolute inset-y-0 z-20 w-px bg-[#0a84ff]" style={{ left: `${guide.x * 100}%` }} />}
      {guide.y !== null && <i aria-hidden className="pointer-events-none absolute inset-x-0 z-20 h-px bg-[#0a84ff]" style={{ top: `${guide.y * 100}%` }} />}
    </div>
  );
}

/** 스티커 · 글자 그리기. 크기는 판 가로 기준(cqw)이라 판이 작아져도 저장 이미지와 같은 비율 */
export function DecoBody({ item }: { item: Placement & DecoContent }) {
  if (item.kind === "sticker")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={stickerUrl(item.sticker)} alt="" draggable={false} style={{ width: `${item.size * 100}cqw`, maxWidth: "none" }} />;
  if (item.kind === "doodle")
    return (
      <svg viewBox="0 0 100 100" className="block overflow-visible" style={{ width: `${item.size * 100}cqw` }}>
        <InkPath d={DOODLES[item.doodle].d} width={doodleLine(item.doodle)} ink={item.ink} color={item.color} />
      </svg>
    );
  return <TextBody item={item} />;
}

function TextBody({ item }: { item: Placement & Extract<DecoContent, { kind: "text" }> }) {
  useEffect(() => void loadFont(item.font), [item.font]);
  const f = fontInfo(item.font);
  const t = textInk(item.ink);
  const paper = t.paper && TEXT_PAPER[t.paper];
  const mixed = isMix(item.color);
  const tints = letterColors(item.text, item.color);
  /** 색이 하나면 글자를 그대로, 여러 색이면 한 글자씩 칠함. 겹(glow)마다 색이 다르므로 칠할 색은 paint 가 정함 */
  const paintLine = (text: string, line: number, paint: (c: string) => React.CSSProperties) =>
    mixed ? letters(text).map((ch, k) => <span key={k} style={paint(tints[line][k])}>{ch}</span>) : text;
  const one = colorsOf(item.color)[0];
  return (
    <span className="block text-center" style={{ fontFamily: f.css, fontWeight: f.weight, fontSize: `${item.size * 100}cqw`, lineHeight: textLine(t.paper), color: letterFill(t, item.color, one) }}>
      {item.text.split("\n").map((text, i) => (
        <span key={i} className="relative mx-auto block w-fit whitespace-pre" style={{ transform: t.paper ? `rotate(${lineTilt(t.paper, i)}deg)` : undefined }}>
          {paper && text && (
            <span aria-hidden className="absolute" style={{ inset: `${paper.top}em -${paper.x}em auto`, height: `${paper.h}em`, background: mixed ? `linear-gradient(90deg,${colorsOf(item.color).map(paper.fill).join(",")})` : paper.fill(one), boxShadow: t.paper === "cut" ? "0 0.05em 0.12em rgb(40 24 32 / 0.32)" : undefined }} />
          )}
          {t.layers(one).map((l, k) => {
            const stroke = (c: string): React.CSSProperties => ({ color: c, WebkitTextStroke: `${item.size * l.w * 100}cqw ${c}` });
            return (
              <span key={k} aria-hidden className="absolute inset-0" style={{ opacity: l.alpha, strokeLinejoin: "round", ...stroke(l.color) }}>
                {paintLine(text, i, (c) => stroke(t.layers(c)[k].color))}
              </span>
            );
          })}
          <span className="relative">{paintLine(text, i, (c) => ({ color: letterFill(t, item.color, c) })) || " "}</span>
          {t.glitter && (
            <span aria-hidden className="absolute inset-0" style={{ color: "transparent", background: `url(${GLITTER_TILE}) 0 0/${item.size * GLITTER_EM * 100}cqw`, WebkitBackgroundClip: "text", backgroundClip: "text" }}>
              {text}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

export const decoLabel = (item: DecoContent) => (item.kind === "sticker" ? stickerLabel(item.sticker) : item.kind === "doodle" ? `${DOODLES[item.doodle].label} 낙서` : `글자 "${item.text}"`);
