"use client";

// 꾸미기 도구: 스티커 서랍 · 펜 · 글자 (포토부스 · 영수증이 같이 씀)

import { useEffect, useState, type ReactNode } from "react";
import { DECO_COLORS, DECO_FONTS, loadDecoFonts, newId, type Deco, type DecoFont } from "@/lib/booth/deco";
import { STICKER_GROUPS, stickerUrl } from "@/lib/stickers";
import { cx } from "@/components/ui";

const TOOLS = [
  ["sticker", "스티커"],
  ["pen", "펜"],
  ["text", "글자"],
] as const;
export type Tool = (typeof TOOLS)[number][0];
export type PenState = { color: string; width: number };
export const DEFAULT_PEN: PenState = { color: DECO_COLORS[0], width: 0.012 };

/** 살짝 다른 자리에 놓아서 여러 개를 붙여도 겹쳐 보이지 않게 */
const spot = (n: number) => ({ x: 0.5 + ((n % 3) - 1) * 0.12, y: 0.4 + ((n % 4) - 1) * 0.07, rotation: ((n * 47) % 24) - 12 });

export function StickerDrawer({ onPick }: { onPick: (sticker: string) => void }) {
  const [group, setGroup] = useState(STICKER_GROUPS[0].id);
  const items = STICKER_GROUPS.find((g) => g.id === group)!.items;
  return (
    <div>
      <div className="flex gap-1.5">
        {STICKER_GROUPS.map((g) => (
          <button key={g.id} aria-pressed={g.id === group} onClick={() => setGroup(g.id)} className={cx("h-8 rounded-full px-3 text-[13px] font-bold", g.id === group ? "bg-ink/10" : "text-sub")}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="mt-2 grid max-h-[132px] grid-cols-6 gap-1.5 overflow-y-auto">
        {items.map((s) => (
          <button key={s.id} aria-label={`${s.label} 붙이기`} onClick={() => onPick(s.id)} className="flex h-14 items-center justify-center rounded-[14px] p-1.5 active:bg-ink/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stickerUrl(s.id)} alt="" className="max-h-full max-w-full" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ColorDots({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {DECO_COLORS.map((c) => (
        <button
          key={c}
          aria-label={`색 ${c}`}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          className={cx("size-9 rounded-full ring-1 ring-ink/20", value === c && "ring-[3px] ring-(--t-accent) ring-offset-2")}
          style={{ background: c }}
        />
      ))}
    </div>
  );
}

export function TextTool({ onAdd }: { onAdd: (text: string, color: string, font: DecoFont) => void }) {
  const [text, setText] = useState("");
  const [color, setColor] = useState(DECO_COLORS[0]);
  const [font, setFont] = useState<DecoFont>("round");
  const add = () => {
    if (!text.trim()) return;
    onAdd(text.trim(), color, font);
    setText("");
  };
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          aria-label="넣을 글자"
          value={text}
          maxLength={20}
          placeholder="20자까지"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && add()}
          className="h-11 min-w-0 flex-1 rounded-full bg-ink/5 px-4 text-[16px] outline-none focus:ring-2 focus:ring-(--t-accent)"
          style={{ fontFamily: DECO_FONTS[font].css }}
        />
        <button onClick={add} disabled={!text.trim()} className="grad-primary h-11 rounded-full px-5 text-[14px] font-bold disabled:opacity-40">
          넣기
        </button>
      </div>
      <div className="flex gap-1.5">
        {(Object.keys(DECO_FONTS) as DecoFont[]).map((f) => (
          <button key={f} aria-pressed={font === f} onClick={() => setFont(f)} className={cx("h-8 rounded-full px-3 text-[14px]", font === f ? "bg-ink/10" : "text-sub")} style={{ fontFamily: DECO_FONTS[f].css, fontWeight: DECO_FONTS[f].weight }}>
            {DECO_FONTS[f].label}
          </button>
        ))}
      </div>
      <ColorDots value={color} onChange={setColor} />
    </div>
  );
}

export function DecoTools({
  deco,
  setDeco,
  tool,
  setTool,
  pen,
  setPen,
  onAdded,
  extra = [],
}: {
  deco: Deco;
  setDeco: (d: Deco) => void;
  tool: string;
  setTool: (t: string) => void;
  pen: PenState;
  setPen: (p: PenState) => void;
  onAdded: (id: string) => void;
  /** 화면마다 더 있는 탭 (예: 스탬프 · 프레임) */
  extra?: { id: string; label: string; body: ReactNode }[];
}) {
  useEffect(() => {
    loadDecoFonts();
  }, []);
  const add = (content: { kind: "sticker"; sticker: string; size: number } | { kind: "text"; text: string; color: string; font: DecoFont; size: number }) => {
    const id = newId();
    setDeco({ ...deco, items: [...deco.items, { id, ...spot(deco.items.length), ...content }] });
    onAdded(id);
  };
  return (
    <div>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-ink/10">
        {[...TOOLS.map(([id, label]) => ({ id, label })), ...extra].map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tool === t.id}
            onClick={() => setTool(t.id)}
            className={cx("h-11 shrink-0 border-b-[2.5px] px-3.5 text-[15px] font-bold", tool === t.id ? "border-(--t-accent)" : "border-transparent text-sub")}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="min-h-[178px] pt-3">
        {tool === "sticker" && <StickerDrawer onPick={(sticker) => add({ kind: "sticker", sticker, size: sticker.startsWith("word") ? 0.34 : 0.2 })} />}
        {tool === "text" && <TextTool onAdd={(text, color, font) => add({ kind: "text", text, color, font, size: 0.085 })} />}
        {tool === "pen" && (
          <div className="space-y-4">
            <ColorDots value={pen.color} onChange={(color) => setPen({ ...pen, color })} />
            <div className="flex items-center gap-3">
              <label htmlFor="pen-width" className="text-[13px] text-sub">
                굵기
              </label>
              <input id="pen-width" type="range" min={0.004} max={0.03} step={0.002} value={pen.width} onChange={(e) => setPen({ ...pen, width: Number(e.target.value) })} className="flex-1 accent-(--t-accent)" />
              <button onClick={() => setDeco({ ...deco, strokes: deco.strokes.slice(0, -1) })} disabled={!deco.strokes.length} className="h-9 rounded-full bg-ink/5 px-4 text-[13px] font-bold disabled:opacity-40">
                한 획 지우기
              </button>
            </div>
          </div>
        )}
        {extra.find((t) => t.id === tool)?.body}
      </div>
    </div>
  );
}
