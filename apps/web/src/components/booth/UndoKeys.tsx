import { IconRedo, IconUndo } from "@/components/icons";
import type { Steps } from "@/lib/history";

/** 화면 위쪽의 되돌리기 · 다시 하기 */
export function UndoKeys({ history }: { history: Pick<Steps, "undo" | "redo"> }) {
  return (
    <>
      <button aria-label="되돌리기" disabled={!history.undo} onClick={() => history.undo?.()} className="key key-sm flex size-11 items-center justify-center">
        <IconUndo size={19.5} />
      </button>
      <button aria-label="다시 하기" disabled={!history.redo} onClick={() => history.redo?.()} className="key key-sm flex size-11 items-center justify-center">
        <IconRedo size={19.5} />
      </button>
    </>
  );
}
