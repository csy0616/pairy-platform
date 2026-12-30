"use client";

// 꾸미기 도구: 스티커 서랍 · 펜 · 손글씨 · 낙서 (포토부스 · 영수증이 같이 씀)

import { useEffect, useState, type ReactNode } from "react";
import { DECO_COLORS, DECO_FONTS, loadDecoFonts, newId, type Deco, type DecoContent, type DecoFont } from "@/lib/booth/deco";
import { DOODLES, DOODLE_IDS, doodleLine, isFaceDoodle, type DoodleId, type FaceDoodle } from "@/lib/booth/doodles";
import { INKS, INK_IDS, TEXT_INKS, TEXT_INK_IDS, type InkId, type TextInkId } from "@/lib/booth/ink";
import { STICKER_GROUPS, darkSticker, recentStickers, rememberSticker, stickerLabel, stickerSize, stickerUrl } from "@/lib/stickers";
import { cx } from "@/components/ui";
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
export function StickerDrawer({ onPick }: { onPick: (sticker: string) => void }) {
  const [recent] = useState(recentStickers); // 고르는 동안 자리가 바뀌지 않게 열 때 한 번만 읽음
  const [theme, setTheme] = useState(recent.length ? "recent" : STICKER_GROUPS[0].id);
  const now = STICKER_GROUPS.find((g) => g.id === theme);
  const tabs = [...(recent.length ? [{ id: "recent", label: "최근", cover: recent[0], dark: darkSticker(recent[0]) }] : []), ...STICKER_GROUPS];
  const items = now?.items ?? recent.map((id) => ({ id, label: stickerLabel(id) }));
  return (
    <div>
      <div role="radiogroup" aria-label="스티커 테마" className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-1">
        {tabs.map((g) => (
          <button key={g.id} role="radio" aria-checked={g.id === theme} onClick={() => setTheme(g.id)} className={cx("w-[72px] shrink-0 text-center text-[12px]", g.id === theme ? "font-bold" : "text-sub")}>
            <span className={cx("mx-auto flex size-14 items-center justify-center rounded-[16px] p-1.5", g.dark ? "bg-[#3a3560]" : "bg-ink/5", g.id === theme && "ring-2 ring-(--t-accent) ring-inset")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={stickerUrl(g.cover)} alt="" className="max-h-full max-w-full object-contain" />
            </span>
            <span className="mt-1 block truncate">{g.label}</span>
          </button>
        ))}
      </div>
      <div key={theme} className={cx("mt-2 grid max-h-[236px] gap-1.5 overflow-y-auto", now?.wide ? "grid-cols-3" : "grid-cols-4")}>
        {items.map((s) => (
          <button
            key={s.id}
            aria-label={`${s.label} 붙이기`}
            onClick={() => {
              rememberSticker(s.id);
              onPick(s.id);
            }}
            className={cx("flex h-[74px] items-center justify-center rounded-[14px] p-1.5 active:opacity-60", darkSticker(s.id) && "bg-[#3a3560]")}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stickerUrl(s.id)} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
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

/** 펜 종류 고르기: 실제로 그어지는 모양을 미리 보여 줌 */
export function InkPicker({ value, color, onChange }: { value: InkId; color: string; onChange: (i: InkId) => void }) {
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {INK_IDS.map((id) => (
        <button key={id} aria-pressed={value === id} onClick={() => onChange(id)} className={cx("rounded-[14px] pb-1.5 text-[11px]", value === id ? "font-bold ring-2 ring-(--t-accent)" : "text-sub ring-1 ring-ink/10")}>
          <svg viewBox="0 0 64 34" aria-hidden className="mb-1 block w-full rounded-t-[13px] bg-[#4a4468]">
            <InkPath d="M10 22C18 4 26 6 32 18s14 12 22-6" width={4.6} ink={id} color={color} />
          </svg>
          {INKS[id].label}
        </button>
      ))}
    </div>
  );
}

const Chip = ({ on, onClick, children, style }: { on: boolean; onClick: () => void; children: ReactNode; style?: React.CSSProperties }) => (
  <button aria-pressed={on} onClick={onClick} style={style} className={cx("h-9 shrink-0 rounded-full px-3 text-[14px]", on ? "bg-ink/10 font-bold" : "text-sub")}>
    {children}
  </button>
);

const PHRASES = ["lucky girl forever xoxo", "행운이 생길거야!", "밤티 프리티 큐티", "it girl", "오늘 폼 미쳤다", "main character", "so so pretty", "느좋", "xoxo", "추구미 달성", "no bad days", "♡"];

export function TextTool({ onAdd, phrases = [], plain = false }: { plain?: boolean; onAdd: (text: string, color: string, font: DecoFont, ink: TextInkId) => void; phrases?: string[] }) {
  const [text, setText] = useState("");
  const [color, setColor] = useState(plain ? "#1F1A22" : DECO_COLORS[0]);
  const [font, setFont] = useState<DecoFont>("pen");
  const [ink, setInk] = useState<TextInkId>(plain ? "plain" : "neon");
  const add = (t = text) => {
    if (!t.trim()) return;
    onAdd(t.trim(), color, font, ink);
    setText("");
  };
  return (
    <div className="space-y-3">
      <div className="flex h-16 items-center justify-center overflow-hidden rounded-[16px] [container-type:inline-size]" style={{ background: ink === "plain" ? "#F3EBDF" : "#4a4468" }} aria-hidden>
        <DecoBody item={{ kind: "text", text: text || "미리보기", color, font, ink, x: 0, y: 0, size: 0.1, rotation: 0 }} />
      </div>
      <div className="flex gap-2">
        <input
          aria-label="넣을 글자"
          value={text}
          maxLength={30}
          placeholder="30자까지"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && add()}
          className="h-11 min-w-0 flex-1 rounded-full bg-ink/5 px-4 text-[16px] outline-none focus:ring-2 focus:ring-(--t-accent)"
        />
        <button onClick={() => add()} disabled={!text.trim()} className="grad-primary h-11 rounded-full px-5 text-[14px] font-bold disabled:opacity-40">
          넣기
        </button>
      </div>
      <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5">
        {[...phrases, ...PHRASES].map((p) => (
          <button key={p} aria-label={`${p} 넣기`} onClick={() => add(p)} className="h-9 shrink-0 rounded-full bg-ink/5 px-3.5 text-[14px]">
            {p}
          </button>
        ))}
      </div>
      <div className="flex gap-1 overflow-x-auto">
        {TEXT_INK_IDS.map((i) => (
          <Chip key={i} on={ink === i} onClick={() => setInk(i)}>
            {TEXT_INKS[i].label}
          </Chip>
        ))}
      </div>
      <div className="flex gap-1 overflow-x-auto">
        {(Object.keys(DECO_FONTS) as DecoFont[]).map((f) => (
          <Chip key={f} on={font === f} onClick={() => setFont(f)} style={{ fontFamily: DECO_FONTS[f].css, fontWeight: DECO_FONTS[f].weight }}>
            {DECO_FONTS[f].label}
          </Chip>
        ))}
      </div>
      <ColorDots value={color} onChange={setColor} />
    </div>
  );
}

function DoodleTool({ pen, setPen, onPick }: { pen: PenState; setPen: (p: PenState) => void; onPick: (d: DoodleId) => void }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-6 gap-1.5">
        {DOODLE_IDS.map((id) => (
          <button key={id} aria-label={`${DOODLES[id].label} 낙서 넣기`} onClick={() => onPick(id)} className="rounded-[14px] bg-[#4a4468] p-2.5">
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

export function DecoTools({
  deco,
  setDeco,
  tool,
  setTool,
  pen,
  setPen,
  onAdded,
  phrases,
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
  /** 손글씨 앞쪽에 보여 줄 문구 (이름 · 날짜) */
  phrases?: string[];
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
  const add = (content: DecoContent & { size: number }) => {
    const id = newId();
    setDeco({ ...deco, items: [...deco.items, { id, ...spot(deco.items.length, focus), ...(content.kind === "text" && { x: focus.x + focus.w / 2, y: focus.y + focus.h * 0.78, rotation: 355 }), ...content, size: content.size * focus.w }] });
    onAdded(id);
  };
  return (
    <div>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-ink/10">
        {[...lead, ...TOOLS.map(([id, label]) => ({ id, label })), ...extra].map((t) => (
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
        {tool === "sticker" && <StickerDrawer onPick={(sticker) => add({ kind: "sticker", sticker, size: stickerSize(sticker) })} />}
        {tool === "text" && <TextTool plain={plain} phrases={phrases} onAdd={(text, color, font, ink) => add({ kind: "text", text, color, font, ink, size: Math.min(0.12, 0.85 / Array.from(text).reduce((w, ch) => w + (/[ -~]/.test(ch) ? 0.48 : 0.9), 0)) })} />}
        {tool === "doodle" && <DoodleTool pen={pen} setPen={setPen} onPick={(doodle) => onFaceDoodle && isFaceDoodle(doodle) ? onFaceDoodle(doodle, pen) : add({ kind: "doodle", doodle, color: pen.color, ink: pen.ink, size: 0.2 })} />}
        {tool === "pen" && (
          <div className="space-y-4">
            <InkPicker value={pen.ink} color={pen.color} onChange={(ink) => setPen({ ...pen, ink })} />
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
        {[...lead, ...extra].find((t) => t.id === tool)?.body}
      </div>
    </div>
  );
}
