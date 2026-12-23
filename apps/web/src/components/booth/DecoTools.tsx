"use client";

// 꾸미기 도구: 스티커 서랍 · 펜 · 손글씨 · 낙서 (포토부스 · 영수증이 같이 씀)

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DECO_COLORS, DECO_FONTS, loadDecoFonts, newId, type Deco, type DecoContent, type DecoFont } from "@/lib/booth/deco";
import { DOODLES, DOODLE_IDS, doodleLine, isFaceDoodle, type DoodleId, type FaceDoodle } from "@/lib/booth/doodles";
import { INKS, INK_IDS, TEXT_INKS, TEXT_INK_IDS, type InkId, type TextInkId } from "@/lib/booth/ink";
import { STICKER_GROUPS, darkSticker, recentStickers, rememberSticker, stickerLabel, stickerSize, stickerUrl } from "@/lib/stickers";
import { toMiddle } from "@/lib/scroll";
import { cx } from "@/components/ui";
import { useTrayDrag, type DropAt } from "./useTrayDrag";
import { fitText } from "@/lib/booth/deco";
import { DecoBody } from "./DecoBoard";
import { InkPath } from "./Ink";

const TOOLS = [
  ["pen", "네온펜"],
  ["text", "손글씨"],
  ["doodle", "낙서"],
  ["sticker", "스티커"],
] as const;
export type Tool = (typeof TOOLS)[number][0];
export type PenState = { color: string; width: number; ink: InkId };
export const DEFAULT_PEN: PenState = { color: DECO_COLORS[0], width: 0.009, ink: "neon" };

/** 살짝 다른 자리에 놓아서 여러 개를 붙여도 겹쳐 보이지 않게 */
const spot = (n: number, f: Focus) => ({ x: f.x + f.w * (0.5 + ((n % 3) - 1) * 0.12), y: f.y + f.h * (0.4 + ((n % 4) - 1) * 0.07), rotation: ((n * 47) % 24) - 12 });
/** 지금 보고 있는 부분 (판 크기의 0~1). 컷을 확대했으면 그 컷 */
export type Focus = { x: number; y: number; w: number; h: number };
const WHOLE: Focus = { x: 0, y: 0, w: 1, h: 1 };

/** 테마를 고르면 그 테마의 스티커만. 써 본 적이 있으면 최근 쓴 것부터 */
export function StickerDrawer({ onPick }: { /** at 이 있으면 끌어다 놓은 자리 (판 크기의 0~1) */ onPick: (sticker: string, at?: DropAt) => void }) {
  const pick = (id: string, at?: DropAt) => {
    rememberSticker(id);
    onPick(id, at);
  };
  const drag = useTrayDrag(pick);
  const [recent] = useState(recentStickers); // 고르는 동안 자리가 바뀌지 않게 열 때 한 번만 읽음
  const [theme, setTheme] = useState(recent.length ? "recent" : STICKER_GROUPS[0].id);
  const now = STICKER_GROUPS.find((g) => g.id === theme);
  const tabs = [...(recent.length ? [{ id: "recent", label: "최근", cover: recent[0], dark: darkSticker(recent[0]) }] : []), ...STICKER_GROUPS];
  const items = now?.items ?? recent.map((id) => ({ id, label: stickerLabel(id) }));
  return (
    <div>
      <div role="radiogroup" aria-label="스티커 테마" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1">
        {tabs.map((g) => (
          <button key={g.id} role="radio" aria-checked={g.id === theme} onClick={() => setTheme(g.id)} className={cx("w-[72px] shrink-0 text-center text-[12px]", g.id === theme ? "font-bold" : "text-sub")}>
            <span className={cx("mx-auto flex size-14 items-center justify-center rounded-[4px] p-1.5", g.dark ? "bg-[#2a262c]" : "bg-ink/5", g.id === theme && "ring-2 ring-(--t-accent) ring-inset")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={stickerUrl(g.cover)} alt="" className="max-h-full max-w-full object-contain" />
            </span>
            <span className="mt-1 block truncate">{g.label}</span>
          </button>
        ))}
      </div>
      <div key={theme} className={cx("mt-2 grid gap-1.5", now?.wide ? "grid-cols-3" : "grid-cols-4")}>
        {items.map((s) => (
          <button
            key={s.id}
            aria-label={`${s.label} 붙이기`}
            onClick={() => pick(s.id)}
            {...drag(s.id, stickerUrl(s.id))}
            className={cx("flex h-[74px] items-center justify-center rounded-[4px] p-1.5 select-none active:opacity-60 [-webkit-touch-callout:none]", darkSticker(s.id) && "bg-[#2a262c]")}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stickerUrl(s.id)} alt="" loading="lazy" draggable={false} className="pointer-events-none max-h-full max-w-full object-contain" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ColorDots({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-3 p-1">
      {DECO_COLORS.map((c) => (
        <button
          key={c}
          aria-label={`색 ${c}`}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          className={cx("bead size-9", value === c && "is-on")}
          style={{ background: c }}
        />
      ))}
    </div>
  );
}

/** 펜 종류 고르기: 실제로 그어지는 모양을 미리 보여 줌 */
export function InkPicker({ value, color, onChange }: { value: InkId; color: string; onChange: (i: InkId) => void }) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {INK_IDS.map((id) => (
        <button key={id} aria-pressed={value === id} onClick={() => onChange(id)} className={cx("rounded-[4px] pb-1.5 text-[11px]", value === id ? "font-bold ring-2 ring-(--t-accent)" : "text-sub ring-1 ring-ink/10")}>
          <svg viewBox="0 0 64 26" aria-hidden className={cx("mb-1 block w-full rounded-t-[4px]", (id === "plain" && color === "#1F1A22") || id === "marker" ? "bg-ink/5" : "bg-[#2a262c]")}>
            <InkPath d="M10 17C18 1 26 3 32 13s14 11 22-5" width={4.6} ink={id} color={color} />
          </svg>
          {INKS[id].label}
        </button>
      ))}
    </div>
  );
}

const Chip = ({ on, onClick, children, style }: { on: boolean; onClick: () => void; children: ReactNode; style?: React.CSSProperties }) => (
  <button aria-pressed={on} onClick={onClick} style={style} className={cx("key-sm h-10 shrink-0 px-3 text-[14px]", on ? "grad-primary key-down" : "key")}>
    {children}
  </button>
);


/** 다이어리에서는 종이에 어울리는 것부터 */
const PAPER_FIRST: TextInkId[] = ["plain", "marker", "cut", "label"];
/** 어두운 바탕에서 봐야 보이는 글자 */
const BRIGHT = new Set<TextInkId>(["neon", "light", "double", "glitter", "sticker"]);
type NewText = (text: string, color: string, font: DecoFont, ink: TextInkId) => void;
/** first 를 주면 붙어 있는 글자를 고침: 바꿀 때마다 바로 반영 */
export function TextTool({ onAdd, plain = false, first }: { plain?: boolean; onAdd: NewText; first?: { text: string; color: string; font: DecoFont; ink?: TextInkId } }) {
  const [text, setText] = useState(first?.text ?? "");
  const [color, setColor] = useState(first?.color ?? (plain ? "#1F1A22" : DECO_COLORS[0]));
  const [font, setFont] = useState<DecoFont>(first?.font ?? "pen");
  const [ink, setInk] = useState<TextInkId>(first ? (first.ink ?? "sticker") : plain ? "plain" : "neon");
  const live = (p: { text?: string; color?: string; font?: DecoFont; ink?: TextInkId }) => {
    const n = { text, color, font, ink, ...p };
    if (p.text !== undefined) setText(p.text);
    if (p.color) setColor(p.color);
    if (p.font) setFont(p.font);
    if (p.ink) setInk(p.ink);
    if (first && n.text.trim()) onAdd(n.text, n.color, n.font, n.ink);
  };
  const add = () => {
    if (!text.trim()) return;
    onAdd(text.trim(), color, font, ink);
    if (!first) setText("");
  };
  return (
    <div className="space-y-3">
      {!first && (
        <div className="flex h-20 items-center justify-center overflow-hidden rounded-[4px] [container-type:inline-size]" style={{ background: BRIGHT.has(ink) ? "#2a262c" : "#F3EBDF" }} aria-hidden>
          <DecoBody item={{ kind: "text", text: text || "미리보기", color, font, ink, x: 0, y: 0, size: fitText(text || "미리보기", 0.8, text.includes("\n") ? 0.06 : 0.1), rotation: 0 }} />
        </div>
      )}
      <div className="flex items-end gap-2">
        <textarea
          aria-label={first ? "글자 고치기" : "넣을 글자"}
          value={text}
          rows={Math.min(4, text.split("\n").length)}
          maxLength={120}
          placeholder="120자까지, 줄도 바꿀 수 있어요"
          onChange={(e) => live({ text: e.target.value })}
          className="field min-h-11 min-w-0 flex-1 resize-none py-2.5 text-[16px] leading-[1.35]"
        />
        {!first && (
          <button onClick={() => add()} disabled={!text.trim()} className="grad-primary h-11 px-4 text-[14px] font-semibold">
            넣기
          </button>
        )}
      </div>
      <div className="flex gap-1 overflow-x-auto">
        {(plain ? ([...PAPER_FIRST, ...TEXT_INK_IDS.filter((i) => !PAPER_FIRST.includes(i))] as TextInkId[]) : TEXT_INK_IDS).map((i) => (
          <Chip key={i} on={ink === i} onClick={() => live({ ink: i })}>
            {TEXT_INKS[i].label}
          </Chip>
        ))}
      </div>
      <div className="flex gap-1 overflow-x-auto">
        {(Object.keys(DECO_FONTS) as DecoFont[]).map((f) => (
          <Chip key={f} on={font === f} onClick={() => live({ font: f })} style={{ fontFamily: DECO_FONTS[f].css, fontWeight: DECO_FONTS[f].weight }}>
            {DECO_FONTS[f].label}
          </Chip>
        ))}
      </div>
      <ColorDots value={color} onChange={(c) => live({ color: c })} />
    </div>
  );
}

export function DoodleTool({ pen, setPen, onPick }: { pen: PenState; setPen: (p: PenState) => void; onPick: (d: DoodleId) => void }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-6 gap-1.5">
        {DOODLE_IDS.map((id) => (
          <button key={id} aria-label={`${DOODLES[id].label} 낙서 넣기`} onClick={() => onPick(id)} className={cx("rounded-[4px] p-2.5", pen.ink === "plain" || pen.ink === "marker" ? "bg-ink/5" : "bg-[#2a262c]")}>
            <svg viewBox="0 0 100 100" aria-hidden className="block w-full overflow-visible">
              <InkPath d={DOODLES[id].d} width={doodleLine(id)} ink={pen.ink} color={pen.color} />
            </svg>
          </button>
        ))}
      </div>
      <InkPicker value={pen.ink} color={pen.color} onChange={(ink) => setPen({ ...pen, ink })} />
      <ColorDots value={pen.color} onChange={(color) => setPen({ ...pen, color })} />
    </div>
  );
}

export function PenTool({ pen, setPen, onUndo, onClear }: { pen: PenState; setPen: (p: PenState) => void; /** null 이면 그은 선이 없음 */ onUndo: (() => void) | null; onClear: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex gap-1.5">
        <button onClick={() => onUndo?.()} disabled={!onUndo} className="key key-sm h-11 flex-1 text-[13px] font-semibold">
          한 획 지우기
        </button>
        <button onClick={onClear} disabled={!onUndo} className="key key-sm h-11 flex-1 text-[13px] font-semibold">
          모두 지우기
        </button>
      </div>
      <InkPicker value={pen.ink} color={pen.color} onChange={(ink) => setPen({ ...pen, ink })} />
      <ColorDots value={pen.color} onChange={(color) => setPen({ ...pen, color })} />
      <div role="radiogroup" aria-label="펜 굵기" className="flex items-center justify-between">
        {WIDTHS.map((w, i) => (
          <button key={w} role="radio" aria-label={`굵기 ${i + 1}`} aria-checked={pen.width === w} onClick={() => setPen({ ...pen, width: w })} className={cx("flex h-11 flex-1 items-center justify-center", pen.width === w && "bg-ink/8")}>
            <i className="block rounded-full bg-ink" style={{ width: 5 + i * 5, height: 5 + i * 5 }} />
          </button>
        ))}
      </div>
    </div>
  );
}
const WIDTHS = [0.004, 0.006, 0.009, 0.015, 0.024];

export function DecoTools({
  deco,
  setDeco,
  tool,
  setTool,
  pen,
  setPen,
  onAdded,
  focus = WHOLE,
  onFaceDoodle,
  extra = [],
  lead = [],
  plain = false,
}: {
  deco: Deco;
  setDeco: (d: Deco) => void;
  tool: string;
  setTool: (t: string) => void;
  pen: PenState;
  setPen: (p: PenState) => void;
  onAdded: (id: string) => void;
  focus?: Focus;
  /** 고양이 귀처럼 얼굴에 맞추는 낙서. 없으면 아무 데나 놓음 */
  onFaceDoodle?: (d: FaceDoodle, pen: PenState) => void;
  /** 화면마다 더 있는 탭 (예: 스탬프 · 프레임) */
  extra?: { id: string; label: string; body: ReactNode }[];
  /** 하얀 종이 위에 쓰는 화면이면 글자를 네온 대신 검정 기본 잉크로 시작 */
  plain?: boolean;
  /** 맨 앞에 둘 탭 (예: 다이어리의 사진 · 테이프) */
  lead?: { id: string; label: string; body: ReactNode }[];
}) {
  useEffect(() => {
    loadDecoFonts();
  }, []);
  const add = (content: DecoContent & { size: number }, at?: DropAt) => {
    const id = newId();
    setDeco({ ...deco, items: [...deco.items, { id, ...spot(deco.items.length, focus), ...(content.kind === "text" && { x: focus.x + focus.w / 2, y: focus.y + focus.h * 0.78, rotation: 355 }), ...content, size: content.size * focus.w, ...at }] });
    onAdded(id);
  };
  return (
    <Tray label="꾸미기 도구" tabs={[...lead, ...TOOLS.map(([id, label]) => ({ id, label })), ...extra]} tool={tool} setTool={setTool}>
        {tool === "sticker" && <StickerDrawer onPick={(sticker, at) => add({ kind: "sticker", sticker, size: Math.min(0.42, stickerSize(sticker)) }, at)} />}
        {tool === "text" && <TextTool plain={plain} onAdd={(text, color, font, ink) => add({ kind: "text", text, color, font, ink, size: fitText(text, 0.85, 0.12) })} />}
        {tool === "doodle" && <DoodleTool pen={pen} setPen={setPen} onPick={(doodle) => onFaceDoodle && isFaceDoodle(doodle) ? onFaceDoodle(doodle, pen) : add({ kind: "doodle", doodle, color: pen.color, ink: pen.ink, size: 0.2 })} />}
        {tool === "pen" && <PenTool pen={pen} setPen={setPen} onUndo={deco.strokes.length ? () => setDeco({ ...deco, strokes: deco.strokes.slice(0, -1) }) : null} onClear={() => setDeco({ ...deco, strokes: [] })} />}
        {[...lead, ...extra].find((t) => t.id === tool)?.body}
    </Tray>
  );
}

export type TrayTab = { id: string; label: string; /** 서랍을 여는 대신 할 일 */ onOpen?: () => void };
/** 도구 상자: 키캡 탭 한 줄 + 하얀 서랍. 고른 탭이 줄 밖에 있으면 보이는 데로 옮김 */
export function Tray({ label, tabs, tool, setTool, children }: { label: string; tabs: TrayTab[]; tool: string; setTool: (t: string) => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollTo({ top: 0 });
  }, [tool]);
  return (
    <div className="deco-case shrink-0 pt-2.5">
      <div role="tablist" aria-label={label} className="flex gap-1.5 overflow-x-auto px-3 pb-3 [scrollbar-width:none]">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tool === t.id}
            ref={tool === t.id ? toMiddle : undefined}
            onClick={() => {
              if (t.onOpen) t.onOpen();
              else setTool(t.id);
            }}
            className={cx("key-sm h-11 shrink-0 px-3.5 text-[14px] font-semibold", tool === t.id ? "key key-on key-down" : "key")}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div ref={box} className="deco-tray mx-3 h-[min(33dvh,280px)] overflow-y-auto overscroll-contain px-4 pt-3.5 pb-4 pb-safe">
        {children}
      </div>
    </div>
  );
}
