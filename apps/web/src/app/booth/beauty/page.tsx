"use client";

// 뽀샵: 추천(톤과 콘셉트에 맞춰 메이크업 + 필터) · 보정 · 메이크업. 찍기 전에 세트를 고르거나 항목별로 0~5단계. 미리보기는 위에 남아 있어서 바꾸면서 바로 봄

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BEAUTY_GROUPS, BEAUTY_LABEL, BEAUTY_OFF, BEAUTY_PRESETS, loadBeauty, sameBeauty, saveBeauty, type Beauty } from "@/lib/booth/beauty";
import { LENSES, lensChip } from "@/lib/booth/lens";
import { CHEEKS_COLORS, CURLS, MAKEUP_GROUPS, MAKEUP_LABEL, MAKEUP_PRESETS, MOLES, TAILS, TONES } from "@/lib/booth/makeup";
import { BASE_LABEL, CONCEPTS, CONCEPT_IDS, FILTERS_FOR, findBase, loadBase, loadFilter, recommend, saveBase, saveFilter, type Base, type ConceptId } from "@/lib/booth/recommend";
import { TONES as FILTERS, type ToneId } from "@/lib/booth/tone";
import { useHistory } from "@/lib/history";
import { toMiddle } from "@/lib/scroll";
import { Button, TopBar, cx, useToast } from "@/components/ui";
import { CameraView } from "@/components/booth/CameraView";
import { Slot } from "@/components/booth/Digicam";
import { UndoKeys } from "@/components/booth/UndoKeys";
import { useCamera } from "@/components/booth/useCamera";

export default function BeautyPage() {
  const router = useRouter();
  const camera = useCamera();
  const [value, setValue] = useState<Beauty>(BEAUTY_OFF);
  const [mode, setMode] = useState<"pick" | "retouch" | "makeup">("pick");
  const [filter, setFilter] = useState<ToneId>("none");
  const [base, setBase] = useState<Base | null>(null);
  const [finding, setFinding] = useState(false);
  const toast = useToast();
  const [compare, setCompare] = useState(false);
  const [faces, setFaces] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setValue(loadBeauty());
      setFilter(loadFilter());
      setBase(loadBase());
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const put = (v: Beauty, f: ToneId) => {
    setValue(v);
    saveBeauty(v);
    setFilter(f);
    saveFilter(f);
    setCompare(false);
  };
  const history = useHistory({ value, filter }, (t) => put(t.value, t.filter));
  const change = (v: Partial<Beauty>, f = filter) => {
    history.push();
    put({ ...value, ...v }, f);
  };
  const tint = (f: ToneId) => change({}, f);
  /** 고른 콘셉트를 톤에 맞춰 켜기. 지금 켜진 콘셉트가 있으면 톤을 바꿀 때 따라감 */
  const wear = (b: Base, id: ConceptId) => {
    const r = recommend(b, id);
    change(r.makeup, r.filter);
  };
  const on = base && CONCEPT_IDS.find((id) => sameBeauty(recommend(base, id).makeup, value));
  const pickBase = (b: Base) => {
    setBase(b);
    saveBase(b);
    if (on) wear(b, on);
  };
  const find = async () => {
    const c = camera.ready ? camera.grab(3 / 4, 640) : null;
    if (!c) return toast("카메라가 켜지면 다시 눌러 주세요");
    setFinding(true);
    const b = await findBase(c).catch(() => null);
    setFinding(false);
    if (!b) return toast("얼굴이 잘 보이게 하고 다시 눌러 주세요");
    pickBase(b);
    toast(`${BASE_LABEL[b]}으로 보여요. 조명에 따라 다를 수 있어요`);
  };
  const presets: { name: string; value: Partial<Beauty> }[] = mode === "pick" ? [] : mode === "retouch" ? BEAUTY_PRESETS : MAKEUP_PRESETS;
  const groups: { label: string; rows: { key: keyof Beauty; label: string }[] }[] =
    mode === "pick"
      ? []
      : mode === "retouch"
        ? BEAUTY_GROUPS.map((g) => ({ label: g.label, rows: g.keys.map((key) => ({ key, label: BEAUTY_LABEL[key] })) }))
        : MAKEUP_GROUPS.map((g) => ({ label: g.label, rows: g.keys.map((key) => ({ key, label: MAKEUP_LABEL[key] })) }));

  return (
    <main className="flex h-[calc(100dvh-var(--dock,0px))] flex-col px-5">
      <TopBar
        back
        title="뽀샵"
        className="-mx-5 shrink-0"
        right={
          <span className="flex items-center gap-1.5">
            <UndoKeys history={history} />
            <button onClick={() => change(BEAUTY_OFF, "none")} className="ml-1 h-11 px-1 text-[15px] underline underline-offset-4">
              초기화
            </button>
          </span>
        }
      />
      <div className="shrink-0 pt-1 pb-2">
        <div className="screen mx-auto" style={{ maxWidth: "min(100%, 33dvh)" }}>
          <CameraView camera={camera} aspect={3 / 4} beauty={compare ? BEAUTY_OFF : value} filter={compare ? "none" : filter} onFaces={setFaces} className="rounded-none">
            <span hidden={!compare} className="absolute top-2 left-2 bg-[#1f1a22]/65 px-2.5 py-1 text-[12px] font-semibold text-[#fff]">
              원본
            </span>
            <button aria-pressed={compare} onClick={() => setCompare((v) => !v)} className="absolute right-2 bottom-2 bg-[#1f1a22]/65 px-3.5 py-3 text-[13px] font-semibold text-[#fff]">
              {compare ? "돌아가기" : "원본 보기"}
            </button>
          </CameraView>
        </div>
        <Slot
          label="뽀샵 종류"
          className="mt-2.5"
          value={mode}
          options={[
            { id: "pick", label: "추천" },
            { id: "retouch", label: "보정" },
            { id: "makeup", label: "메이크업" },
          ]}
          onChange={setMode}
        />
      </div>
      <div className="-mx-5 min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        <p aria-live="polite" className="text-center text-[13px] text-sub empty:hidden">
          {faces === -1 ? "얼굴을 찾는 파일을 못 받았어요. 인터넷을 확인해 주세요." : faces === 0 ? "얼굴이 화면에 보이면 적용돼요" : ""}
        </p>

        {mode === "pick" && (
          <>
            <section className="mt-2">
              <h2 className="mb-3 border-b border-ink pb-1.5 text-[18px] font-bold">내 톤</h2>
              <div className="flex items-center gap-2">
                <Slot label="내 톤" className="flex-1" value={base ?? ""} options={(["cool", "warm"] as Base[]).map((id) => ({ id, label: BASE_LABEL[id] }))} onChange={(b) => pickBase(b as Base)} />
                <button onClick={find} disabled={finding} className="key key-sm h-11 px-3.5 text-[13px] font-semibold whitespace-nowrap">
                  {finding ? "보는 중…" : "자동으로 찾기"}
                </button>
              </div>
            </section>
            <section className="mt-6">
              <h2 className="mb-3 border-b border-ink pb-1.5 text-[18px] font-bold">콘셉트</h2>
              <div className="grid grid-cols-3 gap-2">
                {CONCEPT_IDS.map((id) => (
                  <button
                    key={id}
                    aria-pressed={on === id}
                    onClick={() => (base ? wear(base, id) : toast("쿨톤인지 웜톤인지 먼저 골라 주세요"))}
                    className={cx("key-sm h-12 text-[14px] font-semibold", on === id ? "grad-primary key-down" : "key")}
                  >
                    {CONCEPTS[id].label}
                  </button>
                ))}
              </div>
              <p aria-live="polite" className="mt-3 min-h-10 text-center text-[13px] leading-relaxed text-sub">
                {on
                  ? `${CHEEKS_COLORS[value.cheek].label} 블러셔, ${LENSES[value.iris].label} 렌즈, ${TONES[value.tone].label} 섀도와 립${filter === "none" ? "" : `, ${FILTERS[filter].label} 필터`}`
                  : "콘셉트를 누르면 메이크업과 필터를 톤에 맞춰 켜요"}
              </p>
            </section>
            <section className="mt-4">
              <h2 className="mb-3 border-b border-ink pb-1.5 text-[18px] font-bold">{base ? `${BASE_LABEL[base]} 추천 필터` : "필터"}</h2>
              <div role="radiogroup" aria-label="필터" className="grid grid-cols-3 gap-2">
                {(["none", ...(base ? FILTERS_FOR[base] : [...FILTERS_FOR.cool.slice(0, 2), ...FILTERS_FOR.warm.slice(0, 2)])] as ToneId[]).map((f) => (
                  <button key={f} role="radio" aria-checked={filter === f} onClick={() => tint(f)} className={cx("key-sm h-11 text-[13px] font-semibold", filter === f ? "grad-primary key-down" : "key")}>
                    {f === "none" ? "필터 없음" : FILTERS[f].label}
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        <div className="mt-2 grid grid-cols-3 gap-2 empty:hidden">
          {presets.map((p) => {
            const on = sameBeauty(p.value, value);
            return (
              <button key={p.name} aria-pressed={on} onClick={() => change(p.value)} className={cx("key-sm h-12 text-[14px] font-semibold whitespace-nowrap", on ? "grad-primary key-down" : "key")}>
                {p.name}
              </button>
            );
          })}
        </div>

        {mode === "makeup" && <Dots label="색" options={TONES} value={value.tone} onChange={(tone) => change({ tone })} className="mt-5" />}

        {groups.map((group) => (
          <section key={group.label} className="mt-6">
            <h2 className="border-b border-ink pb-1.5 text-[18px] font-bold">{group.label}</h2>
            {group.rows.map(({ key: k, label }) => (
              <div key={k}>
                <div className="flex h-12 items-center gap-3">
                  <span id={`b-${k}`} className="w-[84px] text-[14px] font-semibold whitespace-nowrap">
                    {label}
                  </span>
                  <div role="radiogroup" aria-labelledby={`b-${k}`} className="flex flex-1 items-center">
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <button key={n} role="radio" aria-label={n ? `${n}단계` : "끄기"} aria-checked={value[k] === n} onClick={() => change({ [k]: n })} className="flex h-11 flex-1 items-center justify-center">
                        <span className={cx("bead", n ? "size-6" : "size-3.5", value[k] === n && "is-on")} style={{ background: n && n <= value[k] ? "var(--t-accent)" : "#ece6e8" }} />
                      </button>
                    ))}
                  </div>
                </div>
                {k === "liner" && value.liner > 0 && (
                  <Slot label="눈꼬리 모양" className="mb-2 ml-[96px]" value={value.tail} options={TAILS.map((t, id) => ({ id, label: t.label }))} onChange={(tail) => change({ tail })} />
                )}
                {k === "spike" && value.spike > 0 && <Slot label="속눈썹 모양" className="mb-2" value={value.curl} options={CURLS.map((c, id) => ({ id, label: c.label }))} onChange={(curl) => change({ curl })} />}
                {k === "flush" && value.flush > 0 && (
                  <div role="radiogroup" aria-label="블러셔 색" className="-mx-5 mb-2 flex overflow-x-auto px-5 [scrollbar-width:none]">
                    {CHEEKS_COLORS.map((c, n) => (
                      <button
                        key={c.label}
                        role="radio"
                        aria-checked={value.cheek === n}
                        ref={value.cheek === n ? toMiddle : undefined}
                        onClick={() => change({ cheek: n })}
                        className="w-[66px] shrink-0 py-1.5 text-center text-[12px]"
                      >
                        <span className={cx("bead mx-auto block size-9", value.cheek === n && "is-on")} style={{ background: c.dot }} />
                        <span className={cx("mt-1.5 block", value.cheek === n ? "font-bold" : "text-sub")}>{c.label}</span>
                      </button>
                    ))}
                  </div>
                )}
                {k === "lens" && value.lens > 0 && (
                  <div role="radiogroup" aria-label="렌즈" className="-mx-5 mb-2 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none]">
                    {LENSES.map((l, n) => (
                      <button
                        key={l.label}
                        role="radio"
                        aria-checked={value.iris === n}
                        ref={value.iris === n ? toMiddle : undefined}
                        onClick={() => change({ iris: n })}
                        className="w-[62px] shrink-0 py-1 text-center text-[12px]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={lensChip(n)} alt="" className={cx("mx-auto size-[50px] rounded-full", value.iris === n && "shadow-[0_0_0_2px_#fff,0_0_0_4px_var(--t-accent)]")} />
                        <span className={cx("mt-1.5 block", value.iris === n ? "font-bold" : "text-sub")}>{l.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        ))}

        {mode === "makeup" && (
          <section className="mt-6">
            <h2 className="mb-3 border-b border-ink pb-1.5 text-[18px] font-bold">점</h2>
            <Slot label="점 자리" value={value.mole} options={MOLES.map((m, id) => ({ id, label: m.label }))} onChange={(mole) => change({ mole })} />
          </section>
        )}

        <p className="mt-5 text-center text-[12px] leading-relaxed text-sub">
          같이 찍는 사람 모두에게 똑같이 적용돼요. 원본도 함께 저장해요.
          <br />
          보정은 이 기기 안에서만 하고, 얼굴 정보는 저장하지 않아요.
        </p>
        <Button className="mt-4" onClick={() => router.back()}>
          이대로 찍기
        </Button>
      </div>
    </main>
  );
}

/** 색 고르기 */
function Dots({ label, options, value, onChange, className }: { label: string; options: { label: string; dot: string }[]; value: number; onChange: (n: number) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx("flex gap-1", className)}>
      {options.map((o, n) => (
        <button key={o.label} role="radio" aria-checked={value === n} onClick={() => onChange(n)} className="flex h-14 w-14 flex-col items-center justify-center gap-1 text-[12px]">
          <span className={cx("bead size-7", value === n && "is-on")} style={{ background: o.dot }} />
          <span className={value === n ? "font-bold" : "text-sub"}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
