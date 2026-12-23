"use client";

// 한꺼번에 지우기. 무엇을 지울지 골라서

import { Button, Sheet } from "@/components/ui";

export type ClearChoice = { label: string; onClick: () => void; off?: boolean; danger?: boolean };

export function ClearSheet({ open, desc, choices, onClose }: { open: boolean; desc: string; choices: ClearChoice[]; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="text-[20px] font-bold">무엇을 지울까요?</h3>
      <p className="mt-1.5 text-[14px] leading-relaxed text-sub">{desc}</p>
      <div className="mt-5 space-y-2 pb-2">
        {choices.map((c) => (
          <Button
            key={c.label}
            variant={c.danger ? "danger" : "glass"}
            disabled={c.off}
            onClick={() => {
              onClose();
              c.onClick();
            }}
          >
            {c.label}
          </Button>
        ))}
        <Button variant="ghost" onClick={onClose}>
          취소
        </Button>
      </div>
    </Sheet>
  );
}
