"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { loadPeople, useAvatarUrl } from "@/lib/people";
import { uploadPhoto } from "@/lib/upload";
import { Avatar, Button, Sheet, Spinner, useToast } from "@/components/ui";
import { IconCamera } from "@/components/icons";
import { PhotoSource } from "@/components/booth/PhotoSource";

/** 내 프로필 사진: 누르면 바꾸기 · 빼기 */
export function AvatarEditor({ id, name, size = 92 }: { id: string; name: string; size?: number }) {
  const toast = useToast();
  const has = !!useAvatarUrl(id);
  const [menu, setMenu] = useState(false);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = async (make: () => Promise<string | null>) => {
    setBusy(true);
    try {
      await api.setAvatar(await make());
      await loadPeople(true);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button aria-label="프로필 사진 바꾸기" onClick={() => (has ? setMenu(true) : setPicking(true))} disabled={busy} className="relative shrink-0 rounded-full active:opacity-80">
        <Avatar name={name} id={id} size={size} />
        <span className="accent-fill absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full ring-[3px] ring-white">{busy ? <Spinner light className="size-4" /> : <IconCamera size={16} />}</span>
      </button>
      <Sheet open={menu} onClose={() => setMenu(false)}>
        <h3 className="mb-4 text-[20px] font-bold">프로필 사진</h3>
        <div className="space-y-2 pb-2">
          <Button onClick={() => (setMenu(false), setPicking(true))}>새 사진으로 바꾸기</Button>
          <Button variant="ghost" className="text-danger" onClick={() => (setMenu(false), set(async () => null))}>
            사진 빼기
          </Button>
        </div>
      </Sheet>
      <PhotoSource open={picking} onClose={() => setPicking(false)} onPick={(c) => set(async () => (await uploadPhoto(c, true)).id)} />
    </>
  );
}
