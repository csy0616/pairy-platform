/** 펜으로 휙 그은 밑줄. 굵기가 달라지게 면으로 그림 */
export const PenLine = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 120 14" preserveAspectRatio="none" aria-hidden className={className} fill="currentColor">
    <path d="M2 8.2C30 3.4 74 1.6 118 3.1c1.2.1 1 1.5-.2 1.6C88 5.6 58 7 33 10.4c18-1.700 40-2.200 58-1.200 1.400.1 1.300 1.600 0 1.600C66 10.700 40 11.600 21 13.300c-2.400.2-2.600-1.500-.4-2.100 5-1.300 11-2.400 17-3.300C25 8.500 13 9.400 3 10.300.9 10.400.3 8.600 2 8.200z" />
  </svg>
);
