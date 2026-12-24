"use client";

// 그룹 스티커북의 하루 한 장. 꾸미는 화면과 갤러리의 작은 장이 같은 것을 씀

import type { BookItem, BookPage, BookPlacement } from "@/lib/types";
import { weekdayLabel } from "@/lib/date";
import { n } from "@/lib/format";
import { DecoBoard } from "@/components/booth/DecoBoard";
import { BookItemView, bookItemLabel } from "./BookItemView";

const ASPECT = 3 / 4.2;
type Props = {
  day: string;
  page: BookPage;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  onMove?: (id: string, p: BookPlacement, done: boolean) => void;
  onRemove?: (id: string) => void;
  canRemove?: (i: BookItem) => boolean;
};
const none = () => {};

export function BookPaper({ day, page, selected = null, onSelect = none, onMove = none, onRemove = none, canRemove }: Props) {
  const meets = page.meets.map((m) => m.join("♥")).join(", ");
  return (
    <div className="dj-page">
      <DecoBoard
        snap
        items={page.items}
        aspect={ASPECT}
        selected={selected}
        onSelect={onSelect}
        onMove={onMove}
        onRemove={onRemove}
        canRemove={canRemove}
        render={(i) => <BookItemView item={i} day={day} />}
        label={bookItemLabel}
        background={
          <div className="pointer-events-none absolute inset-0 text-[#1f1a22]">
            <div className="flex items-center gap-[2.8cqw] px-[5cqw] pt-[4.4cqw]">
              <b className="text-[8.2cqw] leading-none font-extrabold tracking-tight tabular-nums">{Number(day.slice(8))}</b>
              <span className="min-w-0 leading-tight">
                <span className="block text-[3.2cqw] font-bold">{weekdayLabel(day)}요일</span>
                <span className="block truncate text-[2.8cqw] text-[#6b6170]">{[page.steps > 0 && `함께 ${n(page.steps)}걸음`, meets && `${meets} 맞대기`].filter(Boolean).join(", ") || day.slice(0, 7).replace("-", ".")}</span>
              </span>
            </div>
            {page.items.length === 0 && <p className="absolute inset-x-0 top-[47%] text-center text-[4cqw] text-[#6b6170]">첫 사진이나 스티커를 붙여 보세요</p>}
          </div>
        }
      />
    </div>
  );
}
