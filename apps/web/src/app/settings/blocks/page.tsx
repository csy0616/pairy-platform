"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { Avatar, Button, ErrorState, Loading, TopBar, useToast } from "@/components/ui";

export default function BlocksPage() {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const { data, error, loading, reload } = useLoad(() => api.listBlocks());
  const unblock = async (id: string, name: string) => {
    setBusy(id);
    try {
      await api.unblockUser(id);
      toast(`${name}님 차단을 풀었어요. 친구는 다시 맺어야 해요.`);
      await reload(true);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  return (
    <main className="px-5 pb-6">
      <TopBar back="/settings/account" title="차단한 사람" className="-mx-5" />
      {loading && !data ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />
      ) : data.length === 0 ? (
        <p className="py-20 text-center text-[15px] text-sub">차단한 사람이 없어요</p>
      ) : (
        <ul className="glass divide-y divide-ink/5 rounded-[20px] px-4">
          {data.map((b) => (
            <li key={b.user_id} className="flex items-center gap-3 py-3">
              <Avatar name={b.nickname} id={b.user_id} size={42} />
              <span className="flex-1 truncate text-[16px] font-bold">{b.nickname}</span>
              <Button size="sm" variant="glass" loading={busy === b.user_id} onClick={() => unblock(b.user_id, b.nickname)}>
                차단 풀기
              </Button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
