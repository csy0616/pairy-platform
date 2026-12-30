import { getSupabase } from "@/lib/supabase/client";
import { toApiError } from "@/lib/errors";
import type { DayLog, DayReceipt, DiaryApi, DiaryDay } from "@/lib/types";

function ok<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw toApiError(res.error);
  return res.data as T;
}
const COLS = "day, paper, note, items, strokes, font, bgm";

export const diaryApi: DiaryApi = {
  listDiary: async () => (ok(await getSupabase().from("diary_days").select("day").order("day")) as { day: string }[]).map((d) => d.day),
  getDiary: async (day) => ok(await getSupabase().from("diary_days").select(COLS).eq("day", day).maybeSingle()) as DiaryDay | null,
  async getDiaryMonth(month) {
    const [y, m] = month.split("-").map(Number);
    const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
    return ok(await getSupabase().from("diary_days").select(COLS).gte("day", `${month}-01`).lt("day", next).order("day", { ascending: false })) as DiaryDay[];
  },
  async saveDiary({ day, paper, note, items, strokes, font = "pen", bgm = [] }) {
    ok(await getSupabase().rpc("save_diary", { p_day: day, p_paper: paper, p_note: note, p_items: items, p_strokes: strokes, p_font: font, p_bgm: bgm }));
  },
  async deleteDiary(day) {
    ok(await getSupabase().rpc("delete_diary", { p_day: day }));
  },
  getDayLog: async (day) => ok(await getSupabase().from("day_logs").select("goals, song").eq("day", day).maybeSingle()) as DayLog | null,
  async lastGoals() {
    const row = ok(await getSupabase().from("day_logs").select("goals").order("day", { ascending: false }).limit(1).maybeSingle()) as Pick<DayLog, "goals"> | null;
    return row?.goals.map((g) => g.name) ?? [];
  },
  async saveDayLog(day, { goals, song }) {
    ok(await getSupabase().rpc("save_day_log", { p_day: day, p_goals: goals, p_song: song }));
  },
  getDayReceipt: async (day) => ok(await getSupabase().rpc("my_day_receipt", { p_day: day })) as DayReceipt,
  async photoUrls(ids) {
    if (!ids.length) return {};
    const sb = getSupabase();
    const rows = ok(await sb.from("photos").select("id, owner_id").in("id", ids)) as { id: string; owner_id: string }[];
    if (!rows.length) return {};
    const urls = ok(await sb.storage.from("photos").createSignedUrls(rows.map((r) => `${r.owner_id}/${r.id}.jpg`), 3600)) as { signedUrl: string }[];
    return Object.fromEntries(rows.flatMap((r, i) => (urls[i]?.signedUrl ? [[r.id, urls[i].signedUrl]] : [])));
  },
};
