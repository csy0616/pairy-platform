import { getSupabase } from "@/lib/supabase/client";
import { toApiError } from "@/lib/errors";
import type { DiaryApi, DiaryPage } from "@/lib/types";

function ok<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw toApiError(res.error);
  return res.data as T;
}

export const diaryApi: DiaryApi = {
  listDiary: async () => ok(await getSupabase().from("diary_pages").select("month, page").order("month").order("page")) as { month: string; page: number }[],
  getDiaryPage: async (month, page) =>
    ok(await getSupabase().from("diary_pages").select("month, page, paper, items, strokes").eq("month", month).eq("page", page).maybeSingle()) as DiaryPage | null,
  async saveDiaryPage({ month, page, paper, items, strokes }) {
    ok(await getSupabase().rpc("save_diary_page", { p_month: month, p_page: page, p_paper: paper, p_items: items, p_strokes: strokes }));
  },
  async deleteDiaryPage(month, page) {
    ok(await getSupabase().rpc("delete_diary_page", { p_month: month, p_page: page }));
  },
  async photoUrls(ids) {
    if (!ids.length) return {};
    const sb = getSupabase();
    const rows = ok(await sb.from("photos").select("id, owner_id").in("id", ids)) as { id: string; owner_id: string }[];
    if (!rows.length) return {};
    const urls = ok(await sb.storage.from("photos").createSignedUrls(rows.map((r) => `${r.owner_id}/${r.id}.jpg`), 3600)) as { signedUrl: string }[];
    return Object.fromEntries(rows.flatMap((r, i) => (urls[i]?.signedUrl ? [[r.id, urls[i].signedUrl]] : [])));
  },
};
