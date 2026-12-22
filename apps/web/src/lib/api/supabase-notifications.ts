import { DEFAULT_NOTIFICATIONS } from "@pairy/shared";
import { getSupabase } from "@/lib/supabase/client";
import { ApiError, toApiError } from "@/lib/errors";
import type { NotificationSettings, NotificationsApi } from "@/lib/types";

const COLS = "friend, fam, book, goal, receipt, quiet";
function ok<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw toApiError(res.error);
  return res.data as T;
}

export const notificationsApi: NotificationsApi = {
  async getNotifications() {
    return (ok(await getSupabase().from("notification_settings").select(COLS).maybeSingle()) as NotificationSettings | null) ?? DEFAULT_NOTIFICATIONS;
  },
  async saveNotifications(patch) {
    const sb = getSupabase();
    const { data } = await sb.auth.getUser();
    if (!data.user) throw new ApiError("NOT_AUTHENTICATED");
    return ok(await sb.from("notification_settings").upsert({ user_id: data.user.id, ...patch }).select(COLS).single()) as NotificationSettings;
  },
  async savePushToken(token, platform) {
    ok(await getSupabase().rpc("save_push_token", { p_token: token, p_platform: platform }));
  },
  async removePushToken(token) {
    ok(await getSupabase().from("push_tokens").delete().eq("token", token));
  },
};
