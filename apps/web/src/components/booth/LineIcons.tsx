// 촬영 화면 단추에 새긴 얇은 선 아이콘. 금속 위에서는 도트 아이콘이 거칠어 보여서 따로 둠

import type { ReactNode } from "react";

const line = (d: ReactNode) =>
  function LineIcon({ size = 21 }: { size?: number }) {
    return (
      <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
        {d}
      </svg>
    );
  };

export const LineImage = line(
  <>
    <rect x="3" y="4.6" width="18" height="14.8" rx="2.6" />
    <circle cx="8.2" cy="9.4" r="1.5" />
    <path d="M3.6 17.2 10 11.8l4.2 3.8 2.8-2.6 3.6 3.2" />
  </>,
);
export const LineUsers = line(
  <>
    <circle cx="8.8" cy="8.6" r="3.1" />
    <path d="M2.8 19.2a6 6 0 0 1 12 0M15.4 5.7a3.1 3.1 0 0 1 0 5.8M17.4 13.8a6 6 0 0 1 3.8 5.4" />
  </>,
);
export const LineFace = line(
  <>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M8.2 14.2a4.6 4.6 0 0 0 7.6 0M9 9.6v.1M15 9.6v.1" />
  </>,
);
export const LineGrid = line(<path d="M4.2 4.2h6v6h-6zM13.8 4.2h6v6h-6zM4.2 13.8h6v6h-6zM13.8 13.8h6v6h-6z" />);
export const LineFlip = line(<path d="M5.2 10a7.2 7.2 0 0 1 12.6-2.6L20 9.6M20 5v4.6h-4.6M18.8 14a7.2 7.2 0 0 1-12.6 2.6L4 14.4M4 19v-4.6h4.6" />);
