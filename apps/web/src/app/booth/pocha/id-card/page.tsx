"use client";

// 학생증 카드 (꾸미기용). 칸은 쓰고 싶은 것만 쓰고, 학교 카드에는 구석에 Pairy 로고가 작게 들어감

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { useHistory } from "@/lib/history";
import { canvasBlob } from "@/lib/image";
import { CARD_COLORS, CARD_DESIGNS, cardSlots, cardUrl, fieldMap, idCard, isSchool, namesSchool, stampArt, type CardColor, type CardDesign, type CardSlots } from "@/lib/booth/pocha";
import { cleanField, type CardFields, type FieldKey } from "@/lib/booth/card-fields";
import { Button, Spinner, TopBar, cx, useToast } from "@/components/ui";
import { leaveForShot, takeShot } from "@/lib/booth/handoff";
import { CardIssue } from "@/components/fx/CardIssue";
import { BoothTabs } from "@/components/booth/BoothTabs";
import { UndoKeys } from "@/components/booth/UndoKeys";
import { PhotoSource } from "@/components/booth/PhotoSource";

type Kept = { design: CardDesign; color: CardColor; photo: HTMLCanvasElement | null; fields: CardFields; school: string };
const INPUTS: Record<FieldKey, { label: string; unit?: string }> = {
  name: { label: "이름" },
  second: { label: "닉네임이나 소속" },
  no: { label: "학번" },
  grade: { label: "학년", unit: "학년" },
  cls: { label: "반", unit: "반" },
  year: { label: "태어난 해", unit: "년" },
  month: { label: "태어난 달", unit: "월" },
  day: { label: "태어난 날", unit: "일" },
};
const ROWS: FieldKey[][] = [["name", "second"], ["no"], ["grade", "cls"], ["year", "month", "day"]];

export default function IdCardPage() {
  const router = useRouter();
  const toast = useToast();
  const [card, setCard] = useState<Kept>({ design: "schoolKr", color: "navy", photo: null, fields: {}, school: "페어리 고등학교" });
  const { design, color, photo, fields, school } = card;
  const history = useHistory(card, setCard);
  /** 되돌릴 수 있게 바꾸기. key 가 같은 일이 이어지면 (글자 쓰기) 한 단계 */
  const change = (next: Partial<Kept>, key?: string) => {
    history.push(key);
    setCard({ ...card, ...next });
  };
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [issued, setIssued] = useState<{ blank: string; full: string; stamp: string; slots: CardSlots } | null>(null);
  const [photoId, setPhotoId] = useState<string | null>(null);

  useEffect(() => {
    api
      .getMe()
      .then((me) => setCard((c) => ({ ...c, fields: { ...c.fields, name: c.fields.name ?? me.nickname } })))
      .catch(() => {});
  }, []);

  // 사진을 찍으러 갔다 돌아오면 만들던 카드에 이어서
  useEffect(() => {
    const t = setTimeout(() => {
      const back = takeShot<Kept>("id-card");
      if (!back) return;
      setCard((c) => ({ ...c, ...back.state, photo: back.shot ?? back.state?.photo ?? null }));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let alive = true;
    idCard({ design, color, photo, fields, school }).then((c) => alive && setPreview(c.toDataURL("image/jpeg", 0.85)));
    return () => {
      alive = false;
    };
  }, [design, color, photo, fields, school]);

  /** 저장은 뒤에서 하고, 그동안 발급되는 장면을 보여 줌 */
  const issue = async () => {
    setSaving(true);
    try {
      const input = { design, color, photo, fields, school };
      const [blank, full, final, slots] = await Promise.all([
        idCard({ ...input, photo: null, fields: {}, clear: true, unsealed: true }),
        idCard({ ...input, clear: true }),
        idCard(input),
        cardSlots(design, fields),
      ]);
      setIssued({ blank: blank.toDataURL(), full: full.toDataURL(), stamp: stampArt(design, full).toDataURL(), slots });
      const p = await api.savePhoto({ blob: await canvasBlob(final, "image/jpeg", 0.93), kind: "student", width: final.width, height: final.height });
      setPhotoId(p.id);
    } catch (e) {
      setIssued(null);
      toast(errorMessage(e));
      setSaving(false);
    }
  };

  const pick = (d: CardDesign) => {
    // 학교 카드는 남색, 나머지는 핑크가 원래 색. 색을 직접 바꿨으면 그대로 둠
    const own = isSchool(d) !== isSchool(design) && color === (isSchool(design) ? "navy" : "pink");
    change({ design: d, ...(own && { color: isSchool(d) ? "navy" : "pink" }) });
  };
  const map = fieldMap(design);
  const rows = ROWS.map((row) => row.filter((k) => map.slots[k] || (map.date && ["year", "month", "day"].includes(k)))).filter((row) => row.length);
  const field = "field h-12 w-full px-1 text-[16px] outline-none";
  return (
    <main className="px-5 pb-8">
      <TopBar
        back
        title="학생증 만들기"
        className="-mx-5"
        right={
          <span className="flex gap-1.5">
            <UndoKeys history={history} />
          </span>
        }
      />
      <BoothTabs current="/booth/pocha/id-card" />
      <button onClick={() => setPicking(true)} aria-label={photo ? "사진 바꾸기" : "사진 고르기"} className="flex w-full items-center justify-center" style={{ aspectRatio: "1200/772" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview ? <img src={preview} alt="학생증 카드 미리보기" className="size-full rounded-[4px] object-contain" /> : <Spinner />}
      </button>
      <Button size="sm" variant="glass" className="mx-auto mt-3 flex" onClick={() => setPicking(true)}>
        {photo ? "사진 바꾸기" : "사진 고르기"}
      </Button>

      {[true, false].map((school) => (
        <section key={String(school)}>
          <h2 className="mt-5 mb-2 text-[15px] font-bold">{school ? "학교 학생증" : "꾸민 학생증"}</h2>
          <div className={cx("grid gap-2", school ? "grid-cols-2" : "grid-cols-3")}>
            {(Object.keys(CARD_DESIGNS) as CardDesign[])
              .filter((d) => isSchool(d) === school)
              .map((d) => (
                <button key={d} aria-pressed={design === d} onClick={() => pick(d)} className={cx("rounded-[4px] p-1.5 text-[12px]", design === d ? "bg-ink/5 font-bold ring-2 ring-(--t-accent)" : "text-sub")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cardUrl(d)} alt="" className={cx("aspect-[1200/772] w-full object-contain", school && "drop-shadow-[0_1px_2px_rgb(0_0_0/0.18)]")} />
                  <span className="mt-1 block">{CARD_DESIGNS[d]}</span>
                </button>
              ))}
          </div>
        </section>
      ))}

      <h2 className="mt-5 mb-2 text-[15px] font-bold">컬러</h2>
      <div className="flex flex-wrap gap-2.5">
        {(Object.keys(CARD_COLORS) as CardColor[]).map((c) => {
          const v = CARD_COLORS[c];
          return (
            <button
              key={c}
              aria-label={v.label}
              aria-pressed={color === c}
              onClick={() => change({ color: c })}
              className={cx("size-10 rounded-full ring-1 ring-ink/20", color === c && "outline-[2.5px] outline-offset-[3px] outline-(--t-accent)")}
              style={{ background: c === "white" ? "#fff" : c === "black" ? "#242127" : `hsl(${v.hue} 70% ${c === "navy" ? 34 : 78}%)` }}
            />
          );
        })}
      </div>

      <div className="mt-5 space-y-2.5">
        {namesSchool(design) && <input aria-label="학교 이름" placeholder="학교 이름" value={school} maxLength={18} onChange={(e) => change({ school: e.target.value }, "school")} className={field} />}
        {rows.map((keys) => (
          <div key={keys[0]} className="flex gap-2.5">
            {keys.map((k) => (
              <label key={k} className={cx("field flex h-12 min-w-0 items-center px-1", k === "year" ? "flex-[1.5]" : "flex-1")}>
                <input
                  aria-label={INPUTS[k].label}
                  placeholder={INPUTS[k].unit ? "" : INPUTS[k].label}
                  inputMode={["year", "month", "day"].includes(k) ? "numeric" : undefined}
                  autoComplete="off"
                  value={fields[k] ?? ""}
                  onChange={(e) => change({ fields: { ...fields, [k]: cleanField(k, e.target.value) } }, k)}
                  className="w-full min-w-0 bg-transparent text-[16px] outline-none"
                />
                {INPUTS[k].unit && <span className="shrink-0 pl-1.5 text-[14px] text-sub">{INPUTS[k].unit}</span>}
              </label>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-[12px] leading-relaxed text-sub">
        쓰고 싶은 칸만 채워도 돼요. 쓴 내용은 카드 사진에 그대로 보여요.
      </p>
      <Button className="mt-4" onClick={issue} loading={saving} disabled={!photo}>
        완성! 발급받기
      </Button>
      <PhotoSource open={picking} onClose={() => setPicking(false)} onPick={(photo) => change({ photo })} studio={{ to: "id-card", leave: () => leaveForShot("id-card", { design, color, photo, fields, school } satisfies Kept) }} />
      {issued && (
        <CardIssue
          {...issued}
          saved={!!photoId}
          onBinder={() => router.push(`/binder?new=${photoId}`)}
          onPhoto={() => router.push(`/photo/${photoId}`)}
        />
      )}
    </main>
  );
}
