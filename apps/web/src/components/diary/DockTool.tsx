import type { ReactNode } from "react";

/** 아래 독의 단추 하나 (.dj-dock 안에서) */
export const DockTool = ({ icon, label, onClick, ...rest }: { icon: ReactNode; label: string; onClick: () => void; disabled?: boolean; "aria-label"?: string; "aria-pressed"?: boolean }) => (
  <button onClick={onClick} {...rest}>
    <span aria-hidden className="contents">{icon}</span>
    {label}
  </button>
);
