import { getSupabase } from "@/lib/supabase/client";
import { ApiError, toApiError } from "@/lib/errors";
import type { BlockedUser, TrustApi } from "@/lib/types";

async function rpc<T = void>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabase().rpc(fn, args);
  if (error) throw toApiError(error);
  return data as T;
}

export const trustApi: TrustApi = {
  blockUser: (userId) => rpc("block_user", { p_user_id: userId }),
  unblockUser: (userId) => rpc("unblock_user", { p_user_id: userId }),
  listBlocks: () => rpc<BlockedUser[]>("my_blocks"),
  report: ({ kind, targetId, contentId, reason, detail }) =>
    rpc("report_content", { p_kind: kind, p_target_id: targetId, p_content_id: contentId ?? null, p_reason: reason, p_detail: detail ?? null }),

  async deleteMyAccount() {
    const sb = getSupabase();
    const { data } = await sb.auth.getUser();
    if (!data.user) throw new ApiError("NOT_AUTHENTICATED");
    const bucket = sb.storage.from("photos");
    // 계정이 사라지면 파일을 지울 권한도 사라지므로 파일부터. 하나라도 실패하면 계정을 지우지 않고 멈춤
    for (;;) {
      const list = await bucket.list(data.user.id, { limit: 100 });
      if (list.error) throw toApiError(list.error);
      if (!list.data.length) break;
      const removed = await bucket.remove(list.data.map((f) => `${data.user.id}/${f.name}`));
      if (removed.error) throw toApiError(removed.error);
      if (!removed.data.length) throw new ApiError("UNKNOWN", "사진을 지우지 못해서 멈췄어요. 잠시 후 다시 시도해 주세요.");
    }
    await rpc("delete_my_account");
    await sb.auth.signOut({ scope: "local" });
  },
};
