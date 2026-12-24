"use client";

// 꾸미기 화면 틀 (프리쿠라 · 포카 · 영수증 · 다이어리): 위는 빈 책상에 놓인 판, 아래는 도구 상자. 판이 늘 보이게 도구 상자 안만 넘겨 봄
//   가운데 줄은 평소에는 되돌리기 · 다시 · 전체 삭제, 무언가를 고르면 그것을 바꾸는 단추로 바뀜

import { useEffect, useState, type ReactNode } from "react";
import type { ItemAct } from "@/lib/booth/deco";
import type { Steps } from "@/lib/history";
import { useStepGuard } from "@/lib/step-guard";
import { useHideNav } from "@/components/BottomNav";
import { IconBack, IconCopy, IconFront, IconMinus, IconMirror, IconPlus, IconRear, IconRedo, IconTrash, IconUndo } from "@/components/icons";
import { Spinner, TopBar, cx } from "@/components/ui";
import { StepSheet } from "./StepSheet";

type Act = (() => void) | null | undefined;
const ACTS: [ItemAct, string, typeof IconUndo][] = [
  ["up", "앞으로", IconFront],
  ["down", "뒤로", IconRear],
  ["flip", "좌우 반전", IconMirror],
  ["copy", "하나 더", IconCopy],
  ["smaller", "작게", IconMinus],
  ["bigger", "크게", IconPlus],
  ["remove", "지우기", IconTrash],
];

export function Machine({
  back, inner, exit, title, ready, saving, onDone, done = "완성", aspect, desk, stage, hint, history, clear, picked, strip, children, footer,
}: {
  /** 이 화면을 나갈 때 */
  back: () => void;
  /** 뒤로 가면 나가기 전에 먼저 닫을 것 (확대한 컷, 고른 것) */
  inner?: Act;
  /** 나가면 어디로 가는지. 단계 목록의 나가기 단추에 씀 */
  exit: string;
  title: string;
  ready: boolean;
  saving: boolean;
  onDone: () => void;
  done?: string;
  /** 판의 가로 ÷ 세로 */
  aspect: number;
  /** 빈 책상 대신 책상 위에 놓기 (다이어리). 책상 그림 주소 */
  desk?: string;
  stage: ReactNode;
  hint?: string;
  history: Steps;
  /** null 이면 지울 것이 없음 */
  clear: Act;
  /** 고른 것이 있으면 그것을 바꾸는 일 */
  picked?: ((act: ItemAct) => void) | null;
  strip?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useHideNav(true);
  const [asking, setAsking] = useState<null | "leave" | "steps">(null);
  // 뒤로: 열린 것 닫기 -> 꾸민 단계 고르기 -> 나가기
  const guard = useStepGuard(() => {
    if (saving) return true;
    if (asking) setAsking(null);
    else if (inner) inner();
    else if (history.steps.length) setAsking("leave");
    else return false;
    return true;
  }, back);
  return (
    <main className="flex h-[calc(100dvh-var(--dock,0px))] flex-col">
      <TopBar
        title={
          <span className="flex items-center gap-1">
            <button aria-label="뒤로" onClick={guard.back} className="-ml-3 flex size-11 items-center justify-center">
              <IconBack size={20} />
            </button>
            {title}
          </span>
        }
        right={
          <span className="flex gap-2">
          {history.steps.length > 0 && (
            <button onClick={() => setAsking("steps")} className="key key-sm h-11 px-3 text-[13px] font-semibold whitespace-nowrap">
              단계 <span className="num">{history.at}</span>
            </button>
          )}
          <button onClick={onDone} disabled={saving || !ready} className="grad-primary flex h-11 min-w-16 items-center justify-center px-4 text-[14px] font-semibold">
            {saving ? <Spinner light /> : done}
          </button>
          </span>
        }
      />
      <div className={cx("flex min-h-0 flex-1 flex-col overflow-hidden px-3 pt-3", desk ? "desk" : "deck")} style={desk ? { backgroundImage: `url(${desk})` } : undefined}>
        <div className="flex min-h-0 flex-1 items-center justify-center [container-type:size]">
          {desk ? (
            <div className="translate-x-[3.5%]" style={{ width: `min(100cqw - 46px, (100cqh - 22px) * ${aspect})` }}>
              {stage}
            </div>
          ) : (
            <div className="shadow-[0_1px_2px_rgb(30_22_28/0.22),0_8px_18px_-8px_rgb(30_22_28/0.4)]" style={{ width: `min(100cqw - 8px, (100cqh - 14px) * ${aspect})` }}>
              <div className="relative overflow-hidden bg-[#fff]" style={{ aspectRatio: aspect }}>
                {stage}
              </div>
            </div>
          )}
        </div>
        <div className="flex h-[62px] shrink-0 items-center gap-1.5">
          <Key label="되돌리기" Icon={IconUndo} onClick={history.undo} />
          {picked ? (
            <div role="toolbar" aria-label="고른 것 바꾸기" className="flex min-w-0 flex-1 gap-1">
              {ACTS.map(([act, label, Icon]) => (
                <button
                  key={act}
                  aria-label={label}
                  onClick={() => {
                    picked(act);
                  }}
                  className={cx("key key-sm flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5", act === "remove" && "text-danger")}
                >
                  <Icon size={13} />
                  <span className="text-[10px] leading-none font-semibold whitespace-nowrap">{SHORT[act]}</span>
                </button>
              ))}
            </div>
          ) : (
            <>
              <Key label="다시 하기" Icon={IconRedo} onClick={history.redo} />
              <div className="flex min-w-0 flex-1 justify-center overflow-hidden py-1.5">{strip || (hint && <span className="paper-label text-[12px]">{hint}</span>)}</div>
              <Key label="전체 삭제" Icon={IconTrash} onClick={clear} />
            </>
          )}
        </div>
      </div>
      {children}
      {footer}
      <StepSheet open={asking !== null} history={history} exit={asking === "leave" ? exit : undefined} onExit={() => (setAsking(null), guard.exit())} onClose={() => setAsking(null)} />
    </main>
  );
}
const SHORT: Record<ItemAct, string> = { remove: "지우기", copy: "하나 더", flip: "반전", up: "앞으로", down: "뒤로", smaller: "작게", bigger: "크게" };

const Key = ({ label, Icon, onClick }: { label: string; Icon: typeof IconUndo; onClick: Act }) => (
  <button aria-label={label} onClick={() => onClick?.()} disabled={!onClick} className="key key-sm flex size-11 shrink-0 items-center justify-center">
    <Icon size={19.5} />
  </button>
);

/** 컷을 눌러 확대. 맨 앞은 전체 보기 */
export function CutStrip({ cuts, aspect, value, onChange }: { cuts: Blob[]; aspect: number; value: number | null; onChange: (i: number | null) => void }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const list = cuts.map((c) => URL.createObjectURL(c));
    const t = setTimeout(() => setUrls(list), 0);
    return () => {
      clearTimeout(t);
      list.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [cuts]);
  const height = cuts.length > 4 ? 30 : aspect > 1 ? 27 : 40;
  return (
    <div className="flex items-center gap-1 overflow-x-auto px-1.5 py-[5px] [scrollbar-width:none]">
      <button aria-label="전체 보기" aria-pressed={value === null} onClick={() => onChange(null)} className={cx("tile flex h-10 shrink-0 items-center bg-[#fff] px-1.5 text-[12px] font-semibold text-[#1f1a22]", value === null && "is-on")}>
        전체
      </button>
      {cuts.map((_, i) => (
        <button key={i} aria-label={`${i + 1}번 컷 확대`} aria-pressed={value === i} onClick={() => onChange(i)} className="flex h-11 shrink-0 items-center px-0.5">
          <span className={cx("tile block bg-[#ddd] bg-cover bg-center", value === i && "is-on")} style={{ height, width: height * aspect, ...(urls[i] && { backgroundImage: `url(${urls[i]})` }) }} />
        </button>
      ))}
    </div>
  );
}
