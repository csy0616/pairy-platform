import { getSupabase } from "@/lib/supabase/client";
import { toApiError } from "@/lib/errors";
import type { Fairy, FairyApi, Plan, PlanCheck } from "@/lib/types";

function ok<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw toApiError(res.error);
  return res.data as T;
}
const COLS = "id, kind, title, days, day, at, steps, since, until";

export const fairyApi: FairyApi = {
  getFairy: async () => ok(await getSupabase().rpc("my_fairy")) as Fairy,
  feedFairy: async () => ok(await getSupabase().rpc("feed_fairy")) as Fairy,
  saveFairy: async ({ name = null, room = null, wear = null }) => ok(await getSupabase().rpc("save_fairy", { p_name: name, p_room: room, p_wear: wear })) as Fairy,
  listPlans: async () => ok(await getSupabase().from("plans").select(COLS).order("created_at")) as Plan[],
  listChecks: async (from, to) => ok(await getSupabase().from("plan_checks").select("plan_id, day").gte("day", from).lte("day", to)) as PlanCheck[],
  savePlan: async (p) => ok(await getSupabase().rpc("save_plan", { p_id: p.id ?? null, p_kind: p.kind, p_title: p.title, p_days: p.days, p_day: p.day, p_at: p.at, p_steps: p.steps })) as Plan,
  async deletePlan(id) {
    ok(await getSupabase().rpc("delete_plan", { p_id: id }));
  },
  checkPlan: async (id, day, on) => ok(await getSupabase().rpc("check_plan", { p_id: id, p_day: day, p_on: on })) as boolean,
  checkStep: async (id, index, on) => ok(await getSupabase().rpc("check_step", { p_id: id, p_index: index, p_on: on })) as boolean,
};
