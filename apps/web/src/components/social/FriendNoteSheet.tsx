"use client";

// 친구 연락처 편집: 폰 연락처처럼 내가 부르는 이름 · 사진 · 메모. 나에게만 보임

import { useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { loadPeople, usePeople } from "@/lib/people";
import { uploadPhoto } from "@/lib/upload";
import { Avatar, Button, Sheet, useToast } from "@/components/ui";
import { PhotoSource } from "@/components/booth/PhotoSource";

type Target = { id: string; nickname: string };

export function FriendNoteSheet({ target, onClose }: { target: Target | null; onClose: () => void }) {
  return (
    <Sheet open={!!target} onClose={onClose}>
      {target && <Form key={target.id} target={target} onClose={onClose} />}
    </Sheet>
  );
}

function Form({ target, onClose }: { target: Target; onClose: () => void }) {
  const toast = useToast();
  const note = usePeople().get(target.id);
  const [alias, setAlias] = useState(note?.alias ?? "");
  const [memo, setMemo] = useState(note?.memo ?? "");
  // undefined = 그대로, null = 빼기
  const [photo, setPhoto] = useState<HTMLCanvasElement | null | undefined>(undefined);
  const [shown, setShown] = useState(note?.note_photo_url ?? null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const photoId = photo === undefined ? (note?.note_photo_id ?? null) : photo && (await uploadPhoto(photo, true)).id;
      await api.saveFriendNote(target.id, { alias, memo, photoId });
      await loadPeople(true);
      toast("저장했어요");
      onClose();
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };
  const field = "w-full rounded-[16px] bg-ink/5 px-4 text-[16px] outline-none focus:ring-2 focus:ring-(--t-accent)";
  return (
    <div className="pb-2">
      <h3 className="text-[20px] font-bold">연락처 편집</h3>
      <p className="mt-1 text-[14px] text-sub">나에게만 보여요. {target.nickname}님에게는 알리지 않아요.</p>
      <div className="mt-5 flex items-center gap-4">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="" className="size-[84px] rounded-full object-cover" />
        ) : (
          <Avatar name={target.nickname} id={photo === null ? undefined : target.id} size={84} />
        )}
        <div className="flex flex-1 flex-col items-start gap-1">
          <Button size="sm" variant="glass" onClick={() => setPicking(true)}>
            사진 고르기
          </Button>
          {shown && (
            <button onClick={() => (setPhoto(null), setShown(null))} className="min-h-9 px-2 text-[13px] text-sub">
              내가 넣은 사진 빼기
            </button>
          )}
        </div>
      </div>
      <label className="mt-5 block text-[13px] font-bold">
        내가 부르는 이름
        <input value={alias} maxLength={20} onChange={(e) => setAlias(e.target.value)} placeholder={target.nickname} className={`${field} mt-1.5 h-12 font-normal`} />
      </label>
      <label className="mt-4 block text-[13px] font-bold">
        메모
        <textarea value={memo} maxLength={200} rows={3} onChange={(e) => setMemo(e.target.value)} placeholder="생일, 처음 만난 곳, 좋아하는 것" className={`${field} mt-1.5 resize-none py-3 font-normal`} />
      </label>
      <Button className="mt-5" onClick={save} loading={busy}>
        저장하기
      </Button>
      <PhotoSource
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(c) => {
          setPhoto(c);
          setShown(c.toDataURL("image/jpeg", 0.8));
        }}
      />
    </div>
  );
}
