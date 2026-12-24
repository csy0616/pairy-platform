import { CANDY_DAY_MAX, CANDY_WELCOME, PLANS_MAX } from "@pairy/shared";
import { kstDate, shiftDay } from "@/lib/date";
import { ApiError } from "@/lib/errors";
import { idbGet, idbSet } from "@/lib/idb";
import type { Fairy, FairyApi, Plan, PlanCheck } from "@/lib/types";

// 데모 페어리: 이 브라우저의 IndexedDB 에만 저장. 규칙은 supabase/migrations/20261224030000_fairy.sql 과 같음
type Box = { fairy: Omit<Fairy, "candies">; candies: { source: string; day: string }[]; plans: Plan[]; checks: PlanCheck[] };
const KEY = "demo-fairy";
const fresh = (): Box => ({
  fairy: { name: "페어리", fed: 0, fed_at: null, room: "room", wear: "", born: kstDate() },
  candies: Array.from({ length: CANDY_WELCOME }, (_, i) => ({ source: `welcome:${i + 1}`, day: kstDate() })),
  plans: [],
  checks: [],
});
let line: Promise<unknown> = Promise.resolve();
/** 연달아 눌러도 앞의 저장이 끝난 다음에 */
function edit<T>(fn: (b: Box) => T): Promise<T> {
  const run = line.then(async () => {
    const b = (await idbGet<Box>(KEY)) ?? fresh();
    const r = fn(b);
    await idbSet(KEY, b);
    return r;
  });
  line = run.catch(() => {});
  return run;
}
const view = (b: Box): Fairy => ({ ...b.fairy, candies: Math.max(0, b.candies.length - b.fairy.fed) });
function give(b: Box, source: string) {
  const day = kstDate();
  if (b.candies.some((c) => c.source === source) || b.candies.filter((c) => c.day === day && !c.source.startsWith("welcome:")).length >= CANDY_DAY_MAX) return false;
  b.candies.push({ source, day });
  return true;
}
const find = (b: Box, id: string) => {
  const p = b.plans.find((x) => x.id === id);
  if (!p) throw new ApiError("PLAN_NOT_FOUND");
  return p;
};

export const demoFairy = (steps: () => { today: number; goal: number }): FairyApi => ({
  getFairy: () =>
    edit((b) => {
      const s = steps();
      if (s.today >= s.goal) give(b, `steps:${kstDate()}`);
      return view(b);
    }),
  feedFairy: () =>
    edit((b) => {
      if (b.candies.length <= b.fairy.fed) throw new ApiError("NO_CANDY");
      b.fairy = { ...b.fairy, fed: b.fairy.fed + 1, fed_at: new Date().toISOString() };
      return view(b);
    }),
  saveFairy: (v) =>
    edit((b) => {
      b.fairy = { ...b.fairy, ...v, name: v.name?.trim() || b.fairy.name };
      return view(b);
    }),
  listPlans: () => edit((b) => b.plans),
  listChecks: (from, to) => edit((b) => b.checks.filter((c) => c.day >= from && c.day <= to)),
  savePlan: ({ id, ...v }) =>
    edit((b) => {
      if (id) {
        const p = Object.assign(find(b, id), v);
        return { ...p };
      }
      if (b.plans.filter((p) => !p.until).length >= PLANS_MAX) throw new ApiError("TOO_MANY_PLANS");
      const p: Plan = { ...v, id: crypto.randomUUID(), since: kstDate(), until: null };
      b.plans.push(p);
      return p;
    }),
  deletePlan: (id) =>
    edit((b) => {
      const p = find(b, id);
      if (p.kind === "habit" && p.since < kstDate()) p.until = shiftDay(kstDate(), -1);
      else {
        b.plans = b.plans.filter((x) => x !== p);
        b.checks = b.checks.filter((c) => c.plan_id !== id);
      }
    }),
  checkPlan: (id, day, on) =>
    edit((b) => {
      find(b, id);
      if (day > kstDate()) throw new ApiError("PLAN_FUTURE_DAY");
      b.checks = b.checks.filter((c) => !(c.plan_id === id && c.day === day));
      if (!on) return false;
      b.checks.push({ plan_id: id, day });
      return day >= shiftDay(kstDate(), -1) && give(b, `plan:${id}:${day}`);
    }),
  checkStep: (id, index, on) =>
    edit((b) => {
      const p = find(b, id);
      if (!p.steps[index]) throw new ApiError("PLAN_NOT_FOUND");
      p.steps = p.steps.map((s, i) => (i === index ? { ...s, done: on } : s));
      return on && give(b, `step:${id}:${index}`);
    }),
});
