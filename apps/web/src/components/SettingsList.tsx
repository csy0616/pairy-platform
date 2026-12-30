import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevron } from "./icons";

/** 설정 묶음: 명조 제목 + 차림표처럼 이름 ..... 값 */
export function SettingsGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flat mt-9">
      {title && <h2 className="mb-1 border-b border-ink/80 pb-2 text-[20px] font-bold tracking-[-0.03em]">{title}</h2>}
      {children}
    </section>
  );
}

type RowProps = { title: string; desc?: ReactNode; value?: ReactNode; danger?: boolean };

function Inner({ title, desc, value, danger, chevron, leader = true }: RowProps & { chevron?: boolean; leader?: boolean }) {
  return (
    <>
      <span className={desc ? "min-w-0 flex-1" : "shrink-0"}>
        <span className={`block text-[16px] font-medium ${danger ? "text-danger" : ""}`}>{title}</span>
        {desc && <span className="mt-0.5 block text-[13px] text-sub">{desc}</span>}
      </span>
      {!desc && (leader ? <span aria-hidden className="leader" /> : <span className="flex-1" />)}
      {value && <span className="max-w-[60%] shrink-0 truncate text-[15px] text-ink-2">{value}</span>}
      {chevron && <IconChevron size={13} className="shrink-0 text-ink" />}
    </>
  );
}

const ROW = "flex min-h-[50px] w-full items-center gap-2.5 py-2 text-left";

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
      <Inner {...row} leader={!children} />
      {children}
    </div>
  );
}
