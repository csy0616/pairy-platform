"use client";

// 증명사진: 얼굴 가이드에 맞춰 찍기 -> 배경색 · 크기 고르기 -> 인화지 8장 또는 한 장으로 저장
//   ?for=id-card · pocha 로 오면 저장하지 않고 찍은 한 장을 그 카드에 넣음

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { beep } from "@/lib/device";
import { errorMessage } from "@/lib/errors";
import { kstDate } from "@/lib/date";
import { canvasBlob, makeCanvas } from "@/lib/image";
import { BEAUTY_OFF, applyBeauty, isBeautyOff, loadBeauty, type Beauty } from "@/lib/booth/beauty";
import { ID_SIZES, type IdSize } from "@/lib/booth/id-layout";
import { SHOT_FOR, giveShot, shotFor } from "@/lib/booth/handoff";
import { cutOutPerson, prepareSegmenter } from "@/lib/booth/cutout";
import { ID_BACKDROPS, SHEET_TEXT, backdropCss, printSheet, withBackdrop, type BackdropId, type SheetLang } from "@/lib/booth/id-photo";
import { Button, Loading, Sheet, Spinner, cx, useToast } from "@/components/ui";
import { IconBack, IconChevron, IconFace, IconFlip } from "@/components/icons";
import { CameraView } from "@/components/booth/CameraView";
import { BoothHeader, Digicam, SkinPicker, useCameraSkin } from "@/components/booth/Digicam";
import { PrintOut } from "@/components/fx/PrintOut";
import { BoothCount, useStrobe } from "@/components/fx/Strobe";
import { useCamera } from "@/components/booth/useCamera";

type Shot = { photo: HTMLCanvasElement; person: HTMLCanvasElement | null };

function IdPhoto() {
  const router = useRouter();
  const to = shotFor(useSearchParams().get("for"));
  const toast = useToast();
  const camera = useCamera();
  const [beauty, setBeauty] = useState<Beauty>(BEAUTY_OFF);
  const [backdrop, setBackdrop] = useState<BackdropId>("blue");
  const [size, setSize] = useState<IdSize>("id");
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState<null | "shoot" | "save">(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [form, setForm] = useState<"sheet" | "single">(to ? "single" : "sheet");
  const [lang, setLang] = useState<SheetLang>("ja");
  const [menu, setMenu] = useState(false);
  const [skin, setSkin] = useCameraSkin();
  const [preview, setPreview] = useState<string | null>(null);
  const gone = useRef(false);
  const { fire, strobe } = useStrobe();
  const stage = useRef<HTMLDivElement>(null);
  const lit = busy === "shoot";
  const aspect = ID_SIZES[size].w / ID_SIZES[size].h;

  useEffect(() => {
    gone.current = false;
    const t = setTimeout(() => setBeauty(loadBeauty()), 0);
    prepareSegmenter().catch(() => {}); // 찍은 뒤 기다리지 않게 미리
    return () => {
      gone.current = true;
      clearTimeout(t);
    };
  }, []);

  const result = async (s: Shot) => {
    const one = s.person ? withBackdrop(s.person, backdrop) : s.photo;
    return form === "sheet" ? printSheet(one, size, kstDate(), lang) : one;
  };

  useEffect(() => {
    if (!shot) return;
    let alive = true;
    result(shot).then((c) => alive && setPreview(c.toDataURL("image/jpeg", 0.85)));
    return () => {
      alive = false;
    };
    // result 는 아래 값들로만 정해짐
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot, backdrop, form, size, lang]);

  const shoot = async () => {
    setBusy("shoot");
    stage.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    for (let n = 3; n > 0; n--) {
      setCount(n);
      beep(660, 90);
      await new Promise((r) => setTimeout(r, 1000));
      if (gone.current) return;
    }
    setCount(null);
    try {
      const photo = await fire(() => camera.grab(aspect, 826));
      if (!photo) throw new Error("camera");
      await applyBeauty(photo, beauty).catch(() => {});
      const person = await cutOutPerson(photo, { body: true }).catch(() => undefined);
      if (gone.current) return;
      if (person === undefined) toast("배경을 바꾸지 못했어요. 찍은 배경 그대로 저장할 수 있어요.");
      else if (person === null) toast("사람을 찾지 못했어요. 얼굴을 점선에 맞춰 다시 찍어 주세요.");
      setShot({ photo, person: person ?? null });
    } catch {
      toast("사진을 찍지 못했어요. 카메라를 확인해 주세요.");
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!shot) return;
    setBusy("save");
    try {
      const c = await result(shot);
      const [copy, g] = makeCanvas(c.width, c.height);
      g.drawImage(c, 0, 0);
      const p = await api.savePhoto({ blob: await canvasBlob(copy, "image/jpeg", 0.93), kind: "id", width: c.width, height: c.height });
      router.push(`/photo/${p.id}?new=1`);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(null);
    }
  };

  const use = async () => {
    if (!shot || !to) return;
    if (giveShot(to, await result(shot))) router.back();
    else router.replace(SHOT_FOR[to].path);
  };

  const again = () => {
    setShot(null);
    setPreview(null);
  };

  const nextBackdrop = (d: number) => {
    const ids = Object.keys(ID_BACKDROPS) as BackdropId[];
    setBackdrop(ids[(ids.indexOf(backdrop) + d + ids.length) % ids.length]);
  };
  const backdrops = (
    <div className="-mx-5 flex gap-3 overflow-x-auto px-5 py-1">
      {(Object.keys(ID_BACKDROPS) as BackdropId[]).map((b) => (
        <button key={b} aria-pressed={backdrop === b} onClick={() => setBackdrop(b)} className="w-14 shrink-0 text-center">
          <span className={cx("mx-auto block h-16 w-12 rounded-[8px] ring-1 ring-ink/15", backdrop === b && "ring-[3px] ring-(--t-accent)")} style={{ background: backdropCss(b) }} />
          <span className={cx("mt-1 block text-[11px]", backdrop === b ? "font-bold" : "text-sub")}>{ID_BACKDROPS[b].label}</span>
        </button>
      ))}
    </div>
  );

  return (
    <main className="px-5 pb-8">
      <BoothHeader current="/booth/id" to={to} />
      {strobe}
      {/* 미리보기로 바뀌어도 카메라는 켜 둬야 '다시 찍기'가 바로 됨 */}
      <div ref={stage} className={cx("relative -mx-3", lit && "z-[42]", shot && "hidden")}>
        <div aria-hidden className="booth-room" data-on={lit || undefined} />
        <Digicam
          skin={skin}
          aspect={aspect}
          shooting={lit}
          ready={camera.ready}
          shutterLabel="3초 뒤에 찍기"
          onShutter={shoot}
          onMenu={() => setMenu(true)}
          pad={{
            up: { label: "뒤집기", icon: <IconFlip />, onClick: camera.flip },
            left: { label: "이전", icon: <IconBack />, onClick: () => nextBackdrop(-1) },
            right: { label: "다음", icon: <IconChevron />, onClick: () => nextBackdrop(1) },
            down: { label: "뽀샵", icon: <IconFace />, href: "/booth/beauty", on: !isBeautyOff(beauty) },
          }}
          slide={{ label: "사진 크기", value: size, options: (Object.keys(ID_SIZES) as IdSize[]).map((s) => ({ id: s, label: ID_SIZES[s].label })), onChange: setSize }}
          osd={
            <>
              <span className="absolute top-2 left-2.5 flex items-center gap-1.5">
                <span className="size-5 rounded-[4px] ring-1 ring-[#fff]" style={{ background: backdropCss(backdrop) }} />
                배경 {ID_BACKDROPS[backdrop].label}
              </span>
              <span className="absolute top-2 right-2.5">3s</span>
              <span className="absolute inset-x-3 bottom-2 text-center">얼굴을 점선에 맞춰 주세요</span>
            </>
          }
        >
          <CameraView camera={camera} aspect={aspect} beauty={beauty} className="rounded-none">
            <svg
              viewBox="0 0 300 400"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full"
              fill="none"
              stroke="#fff"
              strokeWidth="2.5"
              strokeDasharray="9 8"
            >
              <ellipse cx="150" cy="165" rx="72" ry="96" />
              <path d="M28 400c4-74 52-104 94-112M272 400c-4-74-52-104-94-112" />
            </svg>
            {count !== null && <BoothCount n={count} />}
            {lit && count === null && (
              <span className="absolute inset-0 z-[3] flex flex-col items-center justify-center gap-3 bg-[#1f1a22]/50 text-[14px] font-bold text-[#fff]">
                <Spinner light /> 배경을 바꾸는 중<span className="px-6 text-center text-[12px] font-normal">처음 한 번은 조금 오래 걸려요</span>
              </span>
            )}
          </CameraView>
        </Digicam>
      </div>

      {shot && (
        <div className="flex min-h-[34dvh] flex-col items-center justify-center">
          {preview ? <PrintOut src={preview} alt="완성된 증명사진 미리보기" aspect={form === "sheet" ? 152 / 102 : aspect} maxHeight="38dvh" /> : <Spinner />}
          {!to && (
            <div className="glass mt-4 flex rounded-full p-1">
              {(["sheet", "single"] as const).map((f) => (
                <button key={f} aria-pressed={form === f} onClick={() => setForm(f)} className={cx("h-9 rounded-full px-4 text-[13px] font-bold", form === f ? "bg-ink/10" : "text-sub")}>
                  {f === "sheet" ? "인화지 8장" : "한 장"}
                </button>
              ))}
            </div>
          )}
          {form === "sheet" && (
            <div role="group" aria-label="인화지 안내문 언어" className="mt-2 flex gap-4 text-[13px]">
              {(Object.keys(SHEET_TEXT) as SheetLang[]).map((k) => (
                <button key={k} aria-pressed={lang === k} onClick={() => setLang(k)} className={cx("min-h-9 px-1", lang === k ? "font-bold underline underline-offset-4" : "text-sub")}>
                  {SHEET_TEXT[k].label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {shot?.person && (
        <>
          <h2 className="mt-5 mb-2 text-[15px] font-bold">배경</h2>
          {backdrops}
        </>
      )}

      {shot && (
        <div className="mt-6 flex gap-3">
          <Button variant="glass" className="flex-1" onClick={again} disabled={busy !== null}>
            다시 찍기
          </Button>
          <Button className="flex-1" onClick={to ? use : save} loading={busy === "save"}>
            {to ? `${SHOT_FOR[to].name}에 넣기` : "앨범에 저장"}
          </Button>
        </div>
      )}
      {!to && (
        <p className="mt-3 text-center text-[12px] leading-relaxed text-sub">
          보정하거나 배경을 바꾼 사진은 여권 · 신분증 사진으로 못 쓸 수 있어요.
          <br />
          인화지는 10×15cm(4×6인치)로 실제 크기 인쇄해 주세요.
        </p>
      )}
      <Sheet open={menu} onClose={() => setMenu(false)}>
        <h3 className="mb-2 text-[17px] font-bold">배경</h3>
        {backdrops}
        <h3 className="mt-5 mb-2.5 text-[17px] font-bold">카메라 색</h3>
        <SkinPicker value={skin} onChange={setSkin} />
        <Button className="mt-6 mb-2" onClick={() => setMenu(false)}>
          다 골랐어요
        </Button>
      </Sheet>
    </main>
  );
}

export default function IdPhotoPage() {
  return (
    <Suspense fallback={<Loading />}>
      <IdPhoto />
    </Suspense>
  );
}
