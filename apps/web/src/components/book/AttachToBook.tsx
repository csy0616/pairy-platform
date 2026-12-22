"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { kstDate } from "@/lib/date";
import { errorMessage } from "@/lib/errors";
import { FAM_GRADIENTS } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import type { Photo } from "@/lib/types";
import { Button, Loading, Sheet, useToast } from "@/components/ui";

/** 이미 붙은 것과 똑같은 자리에 겹치지 않게 가운데쯤에서 조금 흩뜨림 */
const randomSpot = () => ({ x: 0.3 + Math.random() * 0.4, y: 0.4 + Math.random() * 0.25, rotation: Math.round(Math.random() * 14 - 7) });

/** 사진을 어느 팸의 오늘 페이지에 붙일지 고르기 */
export function AttachToBook({ open, photo, onClose }: { open: boolean; photo: Photo; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="text-[20px] font-bold">어느 스티커북에 붙일까요?</h3>
      <p className="mt-1 text-[14px] text-sub">오늘 페이지에 붙고, 팸 멤버가 모두 볼 수 있어요</p>
      <FamList photo={photo} />
    </Sheet>
  );
}

function FamList({ photo }: { photo: Photo }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { data, loading } = useLoad(() => api.listMyFams());
  if (loading) return <Loading />;
  if (!data?.length)
    return (
      <div className="pt-6 pb-2">
        <Button href="/fam/new">팸 먼저 만들기</Button>
      </div>
    );
  const attach = async (famId: string) => {
    setBusy(true);
    const day = kstDate();
    try {
      await api.addBookItem(famId, day, {
        kind: "photo",
        photo_id: photo.id,
        aspect: photo.width / photo.height,
        size: photo.width > photo.height ? 0.5 : 0.38,
        ...randomSpot(),
      });
      router.push(`/fam/${famId}/book/${day}`);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };
  return (
    <ul className="mt-4 pb-2">
      {data.map((f) => (
        <li key={f.id}>
          <button disabled={busy} onClick={() => attach(f.id)} className="flex w-full items-center gap-3 py-3 text-left disabled:opacity-50">
            <span className="size-11 rounded-[14px]" style={{ background: FAM_GRADIENTS[f.color] }} />
            <span className="flex-1">
              <span className="block text-[16px] font-bold">{f.name}</span>
              <span className="block text-[13px] text-sub">{f.member_count}명</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
