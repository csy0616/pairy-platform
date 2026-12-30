import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevron } from "./icons";

/** 설정 묶음: 작은 제목 + 카드 하나 */
export function SettingsGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      {title && <h2 className="mb-2 px-2 text-[13px] font-bold text-sub" style={{ fontFamily: "var(--font-sans)" }}>{title}</h2>}
      <div className="glass divide-y divide-ink/5 rounded-[20px] px-4">{children}</div>
    </section>
  );
}

type RowProps = { icon?: ReactNode; title: string; desc?: string; value?: ReactNode; danger?: boolean };

function Inner({ icon, title, desc, value, danger, chevron }: RowProps & { chevron?: boolean }) {
  return (
    <>
      {icon && <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-ink/5 text-ink-2">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-semibold ${danger ? "text-danger" : ""}`}>{title}</span>
        {desc && <span className="block text-[13px] text-sub">{desc}</span>}
      </span>
      {value && <span className="max-w-[55%] shrink-0 truncate text-[14px] text-sub">{value}</span>}
      {chevron && <IconChevron size={18} className="shrink-0 text-mute" />}
    </>
  );
}

const ROW = "flex min-h-[54px] w-full items-center gap-3 py-2.5 text-left";

export function SettingsLink({ href, ...row }: RowProps & { href: string }) {
  return (
    <Link href={href} className={`${ROW} active:opacity-60`}>
      <Inner {...row} chevron />
    </Link>
  );
}

export function SettingsButton({ onClick, disabled, ...row }: RowProps & { onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className={`${ROW} active:opacity-60 disabled:opacity-50`}>
      <Inner {...row} chevron />
    </button>
  );
}

/** 누르는 줄이 아니라 값을 보여 주거나 스위치를 놓는 줄 */
export function SettingsItem({ children, ...row }: RowProps & { children?: ReactNode }) {
  return (
    <div className={ROW}>
      <Inner {...row} />
      {children}
    </div>
  );
}
