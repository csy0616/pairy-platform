import { useRef, type MouseEvent, type PointerEvent } from "react";

/** 종이의 빈 곳을 옆으로 밀어 넘기기. dir: 1 = 다음 날(왼쪽으로 밂), -1 = 앞 날 */
export function useSwipe(on: boolean, turn: (dir: 1 | -1) => void) {
  const from = useRef<{ id: number; x: number; y: number } | null>(null);
  const swiped = useRef(false);
  return {
    onPointerDownCapture: (e: PointerEvent) => {
      swiped.current = false;
      const busy = !on || !e.isPrimary || (e.target as Element).closest(".deco-item, textarea, input");
      from.current = busy ? null : { id: e.pointerId, x: e.clientX, y: e.clientY };
    },
    onPointerUpCapture: (e: PointerEvent) => {
      const f = from.current;
      from.current = null;
      if (!f || f.id !== e.pointerId) return;
      const [dx, dy] = [e.clientX - f.x, e.clientY - f.y];
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      swiped.current = true;
      turn(dx < 0 ? 1 : -1);
    },
    // 밀고 난 뒤 단추가 눌린 것으로 되지 않게
    onClickCapture: (e: MouseEvent) => {
      if (!swiped.current) return;
      swiped.current = false;
      e.stopPropagation();
      e.preventDefault();
    },
  };
}
