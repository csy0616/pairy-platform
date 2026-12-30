"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { avatarArt } from "@/lib/avatar-art";
import { useAvatarUrl } from "@/lib/people";
import { cameFrom } from "@/lib/trail";
import { stickerUrl } from "@/lib/stickers";
import { IconBack } from "./icons";

/** 클래스 합치기. 뒤에 온 클래스가 앞의 같은 속성을 덮어씀 */
export function cx(...c: (string | false | null | undefined)[]) {
  return twMerge(c.filter(Boolean).join(" "));
}

// ---------- 헤더 ----------
/** 뒤로. 링크로 바로 연 화면이라 돌아갈 곳이 없으면 to 로 */
export function goBack(router: { back: () => void; push: (to: string) => void }, to: string) {
  if (cameFrom()) router.back();
  else router.push(to);
}
/** 위 화면으로. 거기서 왔으면 되짚어 가고, 아니면 지금 화면을 바꿔서 뒤로 가기가 맴돌지 않게 */
function goUp(router: { back: () => void; replace: (to: string) => void }, to: string) {
  if (cameFrom() === to.split("?")[0]) router.back();
  else router.replace(to);
}

export function TopBar({
  title,
  back,
  right,
  className,
}: {
  title?: ReactNode;
  back?: string | true;
  right?: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  return (
    <header className={cx("topbar sticky top-0 z-20", className)}>
      <div aria-hidden className="dots h-[calc(env(safe-area-inset-top)+10px)]" />
      <div className="relative flex h-14 items-center gap-1 px-5">
        {back && (
          <button
            aria-label="뒤로"
            onClick={() => (back === true ? goBack(router, "/home") : goUp(router, back))}
            className="-ml-3 flex size-11 shrink-0 items-center justify-center text-ink"
          >
            <IconBack size={20} />
          </button>
        )}
        {title && (
          <h1 className="min-w-0 truncate text-[21px] font-bold tracking-[-0.03em] text-ink">{title}</h1>
        )}
        <div className="ml-auto shrink-0">{right}</div>
      </div>
    </header>
  );
}

// ---------- 버튼 ----------
type BtnVariant = "primary" | "danger" | "glass" | "mint" | "ghost" | "white";
type BtnProps = {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: BtnVariant;
  size?: "lg" | "md" | "sm";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  type?: "button" | "submit";
};
export function Button({
  children,
  onClick,
  href,
  variant = "primary",
  size = "lg",
  disabled,
  loading,
  className,
  type = "button",
}: BtnProps) {
  const cls = cx(
    "inline-flex items-center justify-center gap-2 font-semibold tracking-[-0.01em] disabled:opacity-45",
    size === "lg" && "h-[56px] w-full text-[16px]",
    size === "md" && "h-11 px-6 text-[15px]",
    size === "sm" && "h-9 px-4 text-[14px]",
    variant !== "ghost" && (size === "lg" ? "key-lg" : size === "sm" && "key-sm"),
    variant === "primary" && "grad-primary",
    variant === "danger" && "grad-danger",
    variant === "glass" && "key",
    variant === "mint" && "key",
    variant === "ghost" && "bg-transparent text-sub",
    variant === "white" && "key",
    className,
  );
  if (href)
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  return (
    <button type={type} onClick={onClick} disabled={disabled || loading} className={cls}>
      {loading ? <Spinner light={variant === "primary" || variant === "danger"} /> : children}
    </button>
  );
}

export function Spinner({ light, className }: { light?: boolean; className?: string }) {
  return (
    <span
      className={cx(
        "inline-block size-5 animate-spin rounded-full border-[2.5px]",
        light ? "border-white/40 border-t-white" : "border-violet/20 border-t-violet",
        className,
      )}
    />
  );
}

export function Glass({
  children,
  className,
  href,
  style,
}: {
  children: ReactNode;
  className?: string;
  href?: string;
  style?: CSSProperties;
}) {
  const cls = cx("glass block p-5", className);
  return href ? (
    <Link href={href} className={cx(cls, "active:opacity-70")} style={style}>
      {children}
    </Link>
  ) : (
    <section className={cls} style={style}>
      {children}
    </section>
  );
}

// ---------- 아바타 ----------
export function Avatar({
  name,
  id,
  size = 44,
  ring,
  badge,
  className,
}: {
  name: string;
  id?: string;
  size?: number;
  /** 상태 링 색 (예: 초록=정상, 주황=주의, 빨강=긴급) */
  ring?: string;
  badge?: ReactNode;
  className?: string;
}) {
  const photo = useAvatarUrl(id);
  const art = avatarArt(id ?? name);
  // 우표 한 장: 흰 종이 테두리 안에 사진이나 스티커. 위급할 때는 테두리가 빨개짐
  return (
    <span className={cx("relative inline-flex shrink-0 drop-shadow-[0_1px_1.5px_rgb(40_16_28/0.32)]", className)} style={{ width: size, height: size }}>
      <span className="stamp flex size-full" style={{ "--s": `${size}px`, padding: Math.max(3, size * 0.085), background: ring ?? "#fffdfc" } as CSSProperties}>
        <span className="flex size-full items-center justify-center overflow-hidden" style={{ background: art.tint }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo ?? stickerUrl(art.sticker)} alt="" draggable={false} className={photo ? "size-full object-cover" : "size-[82%] object-contain"} />
        </span>
      </span>
      {badge && <span className="absolute -top-1 -right-1">{badge}</span>}
    </span>
  );
}

export function AvatarStack({
  people,
  size = 40,
  max = 4,
  extra,
}: {
  people: { user_id: string; nickname: string }[];
  size?: number;
  max?: number;
  extra?: number;
}) {
  const more = extra ?? Math.max(0, people.length - max);
  return (
    <div className="flex items-center">
      {people.slice(0, max).map((p, i) => (
        <span key={p.user_id} style={{ marginLeft: i ? -size * 0.2 : 0, rotate: `${[-4, 3, -2, 5][i % 4]}deg` }}>
          <Avatar name={p.nickname} id={p.user_id} size={size} />
        </span>
      ))}
      {more > 0 && (
        <span
          className="ml-1.5 num text-ink-2"
          style={{ fontSize: size * 0.4 }}
        >
          +{more}
        </span>
      )}
    </div>
  );
}

/** 숫자 몇 개를 한 줄로 (칸마다 상자를 두지 않음) */
export function StatRow({ items, className }: { items: [label: string, value: ReactNode][]; className?: string }) {
  return (
    <dl className={cx("flat flex", className)}>
      {items.map(([k, v]) => (
        <div key={k} className="flex flex-1 flex-col-reverse border-l border-ink/70 pr-2 pl-2.5">
          <dt className="mt-1 text-[12px] leading-none text-sub">{k}</dt>
          <dd className="num text-(length:--t-stat) leading-none tracking-[-0.02em]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-[2px] px-2 py-1 text-[12.5px] font-semibold", className)}>
      {children}
    </span>
  );
}

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cx(
        "h-10 shrink-0 px-4.5 text-[14px] font-semibold",
        active ? "grad-primary key-down" : "key",
      )}
    >
      {children}
    </button>
  );
}

export function Toggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative h-[33px] w-[60px] shrink-0 disabled:opacity-40"
    >
      {/* 색은 밑에 깔고, 크롬 테와 그늘은 3D 로 구운 그림 */}
      <span className={cx("absolute inset-[3px] rounded-full transition-colors", checked ? "accent-fill" : "bg-[#cfc9c9]")} />
      <span className="absolute inset-0 bg-[url(/ui/toggle.webp)] bg-size-[100%_100%]" />
      <span className={cx("absolute top-[2.5px] left-[3px] size-7 bg-[url(/props/knob.webp)] bg-size-[100%_100%] drop-shadow-[0_1.5px_1.5px_rgb(40_16_28/0.45)] transition-transform", checked && "translate-x-[26px]")} />
    </button>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-20 text-center">
      <p className="text-[15px] text-sub">{message}</p>
      {onRetry && (
        <Button size="md" variant="glass" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex justify-center py-24">
      <Spinner />
    </div>
  );
}

export function Empty({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-6 py-16 text-center">
      <p className="display text-[20px] font-bold tracking-[-0.03em]">{title}</p>
      {desc && <p className="text-[14px] text-sub">{desc}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

// ---------- 바텀 시트 / 확인창 ----------
export function Sheet({
  open,
  onClose,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal
      className="fixed inset-0 z-50 flex items-end justify-center sheet-scrim"
      onClick={onClose}
    >
      <div
        className={cx(
          "pb-safe animate-slide-up w-full max-w-[430px] sheet-panel max-h-[92dvh] overflow-y-auto px-5",
          className,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div aria-hidden className="dots -mx-5 mb-5 h-2.5" />
        {children}
      </div>
    </div>
  );
}

export function ConfirmSheet({
  open,
  title,
  desc,
  extra,
  confirmLabel,
  danger,
  loading,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  desc?: string;
  extra?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="display text-[23px] leading-snug font-bold tracking-[-0.03em]">{title}</h3>
      {desc && <p className="mt-2 text-[15px] leading-relaxed text-sub">{desc}</p>}
      {extra}
      <div className="mt-6 flex gap-2 pb-2">
        <Button variant="glass" onClick={onClose} className="flex-1">
          취소
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading} className="flex-1">
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  );
}

// ---------- 토스트 ----------
const ToastCtx = createContext<(msg: string) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ text: string; key: number } | null>(null);
  const show = useCallback((text: string) => {
    const key = Date.now();
    setMsg({ text, key });
    setTimeout(() => setMsg((m) => (m?.key === key ? null : m)), 2200);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <div className="pointer-events-none fixed inset-x-0 bottom-32 z-[60] flex justify-center px-6">
          <div key={msg.key} className="animate-slide-up rounded-[3px] bg-ink px-4 py-3 text-[14px] font-semibold text-white">
            {msg.text}
          </div>
        </div>
      )}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
