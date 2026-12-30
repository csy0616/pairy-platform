"use client";

// 페어리 키우기: 방 -> 먹이기 -> 이번 주 -> 그날 할 일 -> 목표
//   할 일을 해내면 별사탕이 날아가 쌓이고, 먹이면 자람. 규칙은 lib/fairy.ts

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { api } from "@/lib/api";
import { dayLabel, kstClock, kstDate, shiftDay, weekdayLabel } from "@/lib/date";
import { vibrate } from "@/lib/device";
import { errorMessage } from "@/lib/errors";
import { STAGES, asleep, dday, growth, isDone, opened, plansOn, sayOf, stageOf, streak, timeLabel } from "@/lib/fairy";
import { CITIES, weatherLines } from "@/lib/weather";
import { useWeather } from "@/lib/weather-store";
import { useLoad } from "@/lib/hooks";
import { reducedMotion, sfx } from "@/lib/sfx";
import type { Fairy, Plan, PlanCheck, PlanInput } from "@/lib/types";
import { IconBack, IconCheck, IconChevron, IconPlus } from "@/components/icons";
import { Button, ErrorState, Loading, TopBar, cx, useToast } from "@/components/ui";
import { DressSheet } from "@/components/fairy/DressSheet";
import { FairyRoom, type FairyAct } from "@/components/fairy/FairyRoom";
import { PlanSheet } from "@/components/fairy/PlanSheet";

const BACK = 60; // 지난 기록을 보는 날 수

export default function FairyPage() {
  const { data, error, loading, reload } = useLoad(async () => {
    const today = kstDate();
    const [fairy, plans, checks] = await Promise.all([api.getFairy(), api.listPlans(), api.listChecks(shiftDay(today, -BACK), today)]);
    return { today, fairy, plans, checks };
  });
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "페어리를 불러오지 못했어요."} onRetry={() => reload()} />;
  return <Room key={data.today} {...data} />;
}

const monday = (day: string) => shiftDay(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

function Room({ today, fairy: first, plans: list0, checks: checks0 }: { today: string; fairy: Fairy; plans: Plan[]; checks: PlanCheck[] }) {
  const toast = useToast();
  const [fairy, setFairy] = useState(first);
  const [plans, setPlans] = useState(list0);
  const [checks, setChecks] = useState(checks0);
  const [day, setDay] = useState(today);
  const [act, setAct] = useState<FairyAct>();
  const [say, setSay] = useState<string | null>(null); // 잠깐 하는 말
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ plan: Plan | null } | null>(null);
  const [saving, setSaving] = useState(false);
  const [dressing, setDressing] = useState(false);
  const [now, setNow] = useState(kstClock);
  const wx = useWeather();
  const jar = useRef<HTMLSpanElement>(null);
  const quiet = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const t = setInterval(() => setNow(kstClock()), 30000);
    return () => {
      clearInterval(t);
      clearTimeout(quiet.current);
    };
  }, []);

  const night = asleep(now.hour);
  const perform = (kind: FairyAct["kind"]) => setAct((a) => ({ kind, n: (a?.n ?? 0) + 1 }));
  const speak = (text: string, ms = 2600) => {
    setSay(text);
    clearTimeout(quiet.current);
    quiet.current = setTimeout(() => setSay(null), ms);
  };
  const fail = (e: unknown) => toast(errorMessage(e));

  const feed = async () => {
    if (busy || !fairy.candies) return;
    setBusy(true);
    try {
      const next = await api.feedFairy();
      const grew = stageOf(next.fed) > stageOf(fairy.fed);
      const gifts = opened(fairy.fed, next.fed);
      setFairy({ ...next, fed: fairy.fed });
      perform("eat");
      vibrate(12);
      const still = reducedMotion();
      setTimeout(
        () => {
          setFairy(next);
          if (grew) {
            perform("grow");
            speak("어…? 몸이 반짝반짝해요", 2100);
            setTimeout(() => {
              sfx.chime();
              vibrate([30, 60, 30, 60, 60]);
              speak(`${STAGES[stageOf(next.fed)].label}이 됐어요!`, 4200);
            }, still ? 0 : 2100);
          } else speak(["냠냠, 맛있어요", "달콤해요!", "하나 더 먹을 수 있어요"][next.fed % 3]);
          if (gifts.length) toast(`방과 장식에 새로 열렸어요: ${gifts.join(", ")}`);
          setTimeout(() => setBusy(false), still ? 0 : grew ? 2600 : 300);
        },
        still ? 0 : 1500,
      );
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  };
  const pet = () => {
    if (busy) return;
    vibrate(10);
    perform("pet");
    const lines = ["헤헤, 간지러워요", "좋아요!", "오늘도 와 줬네요"];
    if (wx) lines.splice(1, 0, weatherLines(wx.w, CITIES[wx.city][0], now.hour)[0]); // 쓰다듬으면 날씨도
    const n = (act?.n ?? 0) % lines.length;
    speak(fairy.fed === 0 ? "살랑살랑…" : night ? "으응… 좋은 꿈 꿨어요" : lines[n], wx && n === 1 ? 3200 : 1800);
  };

  /** 해낸 자리에서 별사탕이 튀어나와 주머니로 */
  const earn = (from: HTMLElement) => {
    setFairy((f) => ({ ...f, candies: f.candies + 1 }));
    speak("별사탕이다!");
    const to = jar.current;
    if (!to || reducedMotion()) return;
    const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
    const el = document.createElement("img");
    el.src = "/fairy/candy.png";
    el.className = "fairy-fly";
    document.body.append(el);
    const [x0, y0, x1, y1] = [a.left + a.width / 2 - 14, a.top + a.height / 2 - 14, b.left + b.width / 2 - 14, b.top + b.height / 2 - 14];
    el.animate(
      [
        { transform: `translate(${x0}px, ${y0}px) scale(.3) rotate(-40deg)` },
        { transform: `translate(${x0 + 14}px, ${y0 - 46}px) scale(1.35) rotate(20deg)`, offset: 0.3, easing: "cubic-bezier(.5,0,.8,.5)" },
        { transform: `translate(${x1}px, ${y1}px) scale(.8) rotate(360deg)` },
      ],
      { duration: 760, easing: "cubic-bezier(.2,.9,.4,1)" },
    ).onfinish = () => {
      el.remove();
      vibrate(12);
      to.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 260 });
    };
  };

  const check = async (p: Plan, el: HTMLElement) => {
    const on = !isDone(checks, p.id, day);
    const put = (v: boolean) => setChecks((l) => (v ? [...l, { plan_id: p.id, day }] : l.filter((c) => !(c.plan_id === p.id && c.day === day))));
    put(on);
    vibrate(on ? 18 : 8);
    try {
      if (await api.checkPlan(p.id, day, on)) earn(el);
    } catch (e) {
      put(!on);
      fail(e);
    }
  };
  const step = async (p: Plan, i: number, el: HTMLElement) => {
    const on = !p.steps[i].done;
    const put = (v: boolean) => setPlans((l) => l.map((x) => (x.id === p.id ? { ...x, steps: x.steps.map((s, k) => (k === i ? { ...s, done: v } : s)) } : x)));
    put(on);
    vibrate(on ? 18 : 8);
    try {
      if (await api.checkStep(p.id, i, on)) earn(el);
      if (on && p.steps.every((s, k) => k === i || s.done)) speak(`${p.title}, 해냈어요!`, 4000);
    } catch (e) {
      put(!on);
      fail(e);
    }
  };
  const save = async (v: PlanInput) => {
    setSaving(true);
    try {
      const p = await api.savePlan(v);
      setPlans((l) => (l.some((x) => x.id === p.id) ? l.map((x) => (x.id === p.id ? p : x)) : [...l, p]));
      if (p.kind === "event" && p.day) setDay(p.day);
      setEditing(null);
    } catch (e) {
      fail(e);
    } finally {
      setSaving(false);
    }
  };
  const remove = async (p: Plan) => {
    setSaving(true);
    try {
      await api.deletePlan(p.id);
      setPlans(await api.listPlans());
      setEditing(null);
      toast(p.kind === "habit" ? "오늘부터 안 나와요. 지난 기록은 남아 있어요" : "지웠어요");
    } catch (e) {
      fail(e);
    } finally {
      setSaving(false);
    }
  };
  const dress = async (v: Partial<Pick<Fairy, "name" | "room" | "wear">>) => {
    setFairy((f) => ({ ...f, ...v }));
    try {
      await api.saveFairy(v);
    } catch (e) {
      fail(e);
    }
  };

  const grow = growth(fairy.fed);
  const start = monday(day);
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(start, i));
  const list = plansOn(plans, checks, day);
  const goals = plans.filter((p) => p.kind === "goal");
  const run = streak(plans, checks, today);
  const line = say ?? sayOf(fairy, plans, checks, today, now);

  return (
    <main className="px-5 pb-8">
      <TopBar
        back="/home"
        title={fairy.name}
        className="-mx-5"
        right={
          <button onClick={() => setDressing(true)} className="key key-sm h-11 px-4 text-[14px] font-semibold">
            꾸미기
          </button>
        }
      />

      <section aria-label="페어리 방" className="fairy-frame relative mt-3">
        <FairyRoom fed={fairy.fed} room={fairy.room} wear={fairy.wear} sleeping={night} act={act} onPet={pet} label={`${STAGES[stageOf(fairy.fed)].label} ${fairy.name}`} />
        <p aria-live="polite" className="fairy-say">
          <span key={line} className="shelf-word inline-block">
            {line}
          </span>
        </p>
      </section>

      <div className="mt-4 flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline justify-between text-[14px]">
            <b className="text-[17px]">{STAGES[stageOf(fairy.fed)].label}</b>
            <span className="text-sub">{grow ? `${grow.label}까지 ${grow.left}개` : `별사탕 ${fairy.fed}개째`}</span>
          </p>
          <span role="progressbar" aria-label="자란 정도" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((grow?.rate ?? 1) * 100)} className="mt-2 block h-[9px] overflow-hidden rounded-full bg-ink/10">
            <span className="block h-full rounded-full bg-(--t-accent) transition-[width] duration-700" style={{ width: `${(grow?.rate ?? 1) * 100}%` }} />
          </span>
        </div>
        <button onClick={feed} disabled={busy || !fairy.candies} aria-label={`별사탕 먹이기, ${fairy.candies}개 있음`} className="grad-primary flex h-14 shrink-0 items-center gap-2 px-5 text-[16px] font-semibold disabled:opacity-45">
          <span ref={jar} className="block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/fairy/candy.png" alt="" className="size-7 [image-rendering:pixelated]" />
          </span>
          먹이기 <span className="num">{fairy.candies}</span>
        </button>
      </div>

      <section aria-label="이번 주" className="mt-9">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold tracking-[-0.03em]">
            {Number(day.slice(5, 7))}월{run > 1 && <span className="ml-2.5 text-[14px] font-semibold tracking-normal text-(--t-accent)">{run}일째 이어서 해냈어요</span>}
          </h2>
          <span className="-mr-3 flex">
            <button aria-label="지난주" disabled={shiftDay(start, -1) < shiftDay(today, -BACK)} onClick={() => setDay(shiftDay(day, -7))} className="flex size-11 items-center justify-center disabled:opacity-25">
              <IconBack size={16} />
            </button>
            <button aria-label="다음 주" onClick={() => setDay(shiftDay(day, 7))} className="flex size-11 items-center justify-center">
              <IconChevron size={16} />
            </button>
          </span>
        </div>
        <div className="mt-1 grid grid-cols-7">
          {week.map((d) => {
            const l = plansOn(plans, checks, d);
            const rate = l.length ? l.filter((p) => isDone(checks, p.id, d)).length / l.length : 0;
            return (
              <button key={d} aria-label={`${dayLabel(d)}, 할 일 ${l.length}개`} aria-current={d === day ? "date" : undefined} onClick={() => setDay(d)} className="flex flex-col items-center gap-1 py-1 text-[12px] text-sub">
                {weekdayLabel(d)}
                <span className={cx("fairy-day num", d === day && "is-on", d === today && "is-today")} style={{ "--rate": rate } as CSSProperties}>
                  {Number(d.slice(8))}
                </span>
                <i aria-hidden className={cx("size-[5px] rounded-full", l.length && rate < 1 ? "bg-ink/25" : "bg-transparent")} />
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="할 일" className="mt-5">
        <div className="flex items-center justify-between border-b border-ink pb-2">
          <h2 className="text-[18px] font-bold">{day === today ? "오늘 할 일" : dayLabel(day)}</h2>
          <button onClick={() => setEditing({ plan: null })} className="key key-sm flex h-11 items-center gap-1.5 px-4 text-[14px] font-semibold">
            <IconPlus size={13} /> 적기
          </button>
        </div>
        {list.length ? (
          <ul>
            {list.map((p) => {
              const on = isDone(checks, p.id, day);
              return (
                <li key={p.id} className="flex items-center gap-1 border-b border-ink/10">
                  <button role="checkbox" aria-checked={on} aria-label={p.title} disabled={day > today} onClick={(e) => check(p, e.currentTarget)} className="-ml-2.5 flex size-14 shrink-0 items-center justify-center disabled:opacity-35">
                    <span className={cx("fairy-box", on && "is-on")}>{on && <IconCheck size={16} />}</span>
                  </button>
                  <button onClick={() => setEditing({ plan: p })} aria-label={`${p.title} 고치기`} className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 text-left">
                    <span className={cx("min-w-0 truncate text-[17px]", on ? "text-sub line-through decoration-1" : "font-semibold")}>{p.title}</span>
                    <span className="shrink-0 text-[13px] text-sub">{p.at ? timeLabel(p.at) : p.kind === "event" ? "일정" : ""}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="py-8 text-center">
            <p className="text-[15px] text-sub break-keep">{plans.length ? "이날은 비어 있어요" : "할 일을 적고 하나씩 해내면 별사탕을 받아요"}</p>
            {!plans.length && (
              <Button size="md" className="mt-4" onClick={() => setEditing({ plan: null })}>
                첫 할 일 적기
              </Button>
            )}
          </div>
        )}
      </section>

      {goals.length > 0 && (
        <section aria-label="목표" className="mt-10">
          <h2 className="border-b border-ink pb-3 text-[18px] font-bold">목표</h2>
          {goals.map((p) => {
            const done = p.steps.filter((s) => s.done).length;
            return (
              <article key={p.id} className="border-b border-ink/10 py-4">
                <button onClick={() => setEditing({ plan: p })} aria-label={`${p.title} 고치기`} className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
                  <span className="min-w-0 truncate text-[18px] font-bold">{p.title}</span>
                  <span className={cx("shrink-0 text-[14px] font-semibold", done === p.steps.length ? "text-(--t-accent)" : "text-sub")}>{done === p.steps.length ? "해냈어요" : p.day ? dday(p.day, today) : `${done}/${p.steps.length}`}</span>
                </button>
                <span aria-hidden className="mt-1 flex gap-1">
                  {p.steps.map((s, i) => (
                    <i key={i} className={cx("h-[7px] flex-1 rounded-full transition-colors duration-500", s.done ? "bg-(--t-accent)" : "bg-ink/10")} />
                  ))}
                </span>
                <ul className="mt-1.5">
                  {p.steps.map((s, i) => (
                    <li key={i}>
                      <button role="checkbox" aria-checked={s.done} onClick={(e) => step(p, i, e.currentTarget.firstElementChild as HTMLElement)} className="flex min-h-11 w-full items-center gap-3 text-left text-[15px]">
                        <span className={cx("fairy-box is-small", s.done && "is-on")}>{s.done && <IconCheck size={13} />}</span>
                        <span className={cx("min-w-0 truncate", s.done && "text-sub line-through decoration-1")}>{s.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </section>
      )}
      <p className="mt-6 text-center text-[13px] text-sub break-keep">오늘 걸음 목표를 채워도 별사탕을 하나 받아요. 하루에 여덟 개까지예요</p>

      <PlanSheet open={!!editing} first={editing?.plan ?? null} day={day < today ? today : day} saving={saving} onClose={() => setEditing(null)} onSave={save} onDelete={remove} />
      <DressSheet open={dressing} fairy={fairy} onClose={() => setDressing(false)} onSave={dress} />
    </main>
  );
}
