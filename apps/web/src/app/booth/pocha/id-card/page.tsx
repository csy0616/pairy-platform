"use client";

// 학생증 카드 (꾸미기용). 생년월일 · 번호 칸은 늘 비어 있고 "신분증이 아니에요" 문구가 항상 들어감

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { kstDate } from "@/lib/date";
import { errorMessage } from "@/lib/errors";
import { canvasBlob } from "@/lib/image";
import { CARD_COLORS, CARD_DESIGNS, cardSlots, cardUrl, idCard, isSchool, namesSchool, stampCanvas, type CardColor, type CardDesign, type CardSlots } from "@/lib/booth/pocha";
import { Button, Spinner, TopBar, cx, useToast } from "@/components/ui";
import { CardIssue } from "@/components/fx/CardIssue";
import { BoothTabs } from "@/components/booth/BoothTabs";
import { PhotoSource } from "@/components/booth/PhotoSource";

export default function IdCardPage() {
  const router = useRouter();
  const toast = useToast();
  const [design, setDesign] = useState<CardDesign>("schoolKr");
  const [color, setColor] = useState<CardColor>("navy");
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [name, setName] = useState("");
  const [second, setSecond] = useState("");
  const [school, setSchool] = useState("페어리 고등학교");
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [issued, setIssued] = useState<{ blank: string; full: string; stamp: string; slots: CardSlots } | null>(null);
  const [photoId, setPhotoId] = useState<string | null>(null);

  useEffect(() => {
    api
      .getMe()
      .then((me) => setName((n) => n || me.nickname))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let alive = true;
    idCard({ design, color, photo, name, second, school }).then((c) => alive && setPreview(c.toDataURL("image/jpeg", 0.85)));
    return () => {
      alive = false;
    };
  }, [design, color, photo, name, second, school]);

  /** 저장은 뒤에서 하고, 그동안 발급되는 장면을 보여 줌 */
  const issue = async () => {
    setSaving(true);
    try {
      const date = kstDate().replaceAll("-", ".");
      const input = { design, color, photo, name, second, school };
      const [blank, full, mark, final] = await Promise.all([
        idCard({ ...input, photo: null, name: "", second: "", clear: true }),
        idCard({ ...input, clear: true }),
        stampCanvas(date),
        idCard({ ...input, stamp: date }),
      ]);
      setIssued({ blank: blank.toDataURL(), full: full.toDataURL(), stamp: mark.toDataURL(), slots: cardSlots(design) });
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
    if (isSchool(d) !== isSchool(design) && color === (isSchool(design) ? "navy" : "pink")) setColor(isSchool(d) ? "navy" : "pink");
    setDesign(d);
  };
  const field = "glass h-12 w-full rounded-[14px] px-3.5 text-[16px] outline-none focus:border-(--t-accent)";
  return (
    <main className="px-5 pb-8">
      <TopBar back="/home" title="학생증 만들기" className="-mx-5" />
      <BoothTabs current="/booth/pocha/id-card" />
      <button onClick={() => setPicking(true)} aria-label={photo ? "사진 바꾸기" : "사진 고르기"} className="flex w-full items-center justify-center" style={{ aspectRatio: "1200/772" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview ? <img src={preview} alt="학생증 카드 미리보기" className="size-full rounded-[14px] object-contain" /> : <Spinner />}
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
                <button key={d} aria-pressed={design === d} onClick={() => pick(d)} className={cx("rounded-[14px] p-1.5 text-[12px]", design === d ? "bg-ink/5 font-bold ring-2 ring-(--t-accent)" : "text-sub")}>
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
              onClick={() => setColor(c)}
              className={cx("size-10 rounded-full ring-1 ring-ink/20", color === c && "ring-[3px] ring-(--t-accent) ring-offset-2")}
              style={{ background: c === "white" ? "#fff" : c === "black" ? "#242127" : `hsl(${v.hue} 70% ${c === "navy" ? 34 : 78}%)` }}
            />
          );
        })}
      </div>

      <div className="mt-5 space-y-2.5">
        {namesSchool(design) && <input aria-label="학교 이름" placeholder="학교 이름" value={school} maxLength={18} onChange={(e) => setSchool(e.target.value)} className={field} />}
        <div className="grid grid-cols-2 gap-2.5">
          <input aria-label="이름" placeholder="이름" value={name} maxLength={12} onChange={(e) => setName(e.target.value)} className={field} />
          <input aria-label="닉네임이나 소속" placeholder="닉네임이나 소속" value={second} maxLength={14} onChange={(e) => setSecond(e.target.value)} className={field} />
        </div>
      </div>
      <p className="mt-3 text-center text-[12px] text-sub">꾸미기용 카드예요 · 생년월일과 번호 칸은 비워 둬요</p>
      <Button className="mt-4" onClick={issue} loading={saving} disabled={!photo}>
        완성! 발급받기
      </Button>
      <PhotoSource open={picking} onClose={() => setPicking(false)} onPick={setPhoto} />
      {issued && (
        <CardIssue
          {...issued}
          texts={[name.trim(), second.trim()]}
          saved={!!photoId}
          onBinder={() => router.push(`/binder?new=${photoId}`)}
          onPhoto={() => router.push(`/photo/${photoId}`)}
        />
      )}
    </main>
  );
}
