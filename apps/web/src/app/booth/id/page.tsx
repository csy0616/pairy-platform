"use client";

// 증명사진 부스: 얼굴 가이드에 맞춰 찍기 -> 부스 화면에서 배경 고르기 -> 인화지 8장 또는 한 장으로 저장
//   ?for=id-card · pocha 로 오면 저장하지 않고 찍은 한 장을 그 카드에 넣음

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { backOver, useBackStep } from "@/lib/back-step";
import { api } from "@/lib/api";
import { toMiddle } from "@/lib/scroll";
import { sfx } from "@/lib/sfx";
import { errorMessage } from "@/lib/errors";
import { kstDate } from "@/lib/date";
import { canvasBlob, drawCover, makeCanvas, resizeFile } from "@/lib/image";
import { BEAUTY_OFF, applyBeauty, isBeautyOff, loadBeauty, type Beauty } from "@/lib/booth/beauty";
import { ID_SIZES, type IdSize } from "@/lib/booth/id-layout";
import { SHOT_FOR, giveShot, shotFor } from "@/lib/booth/handoff";
import { cutOutPerson, prepareSegmenter } from "@/lib/booth/cutout";
import { ID_BACKDROPS, SHEET_TEXT, backdropCss, printSheet, withBackdrop, type BackdropId, type SheetLang } from "@/lib/booth/id-photo";
import { Button, Loading, Spinner, cx, useToast } from "@/components/ui";
import { LineFace, LineImage } from "@/components/booth/LineIcons";
import { useHideNav } from "@/components/BottomNav";
import { CameraView } from "@/components/booth/CameraView";
import { BoothHeader, Digicam, Slot } from "@/components/booth/Digicam";
import { BoothCount, useStrobe } from "@/components/fx/Strobe";
import { useCamera } from "@/components/booth/useCamera";

/** face: 배경 고르는 칸에 넣을 작은 사람 그림 */
type Shot = { photo: HTMLCanvasElement; person: HTMLCanvasElement | null; face: string | null };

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
  const [last, setLast] = useState<Shot | null>(null); // 다시 찍으러 가기 전의 것
  const [form, setForm] = useState<"sheet" | "single">(to ? "single" : "sheet");
  const [lang, setLang] = useState<SheetLang>("ko");
  const file = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const gone = useRef(false);
  useHideNav(busy === "shoot");
  const { fire, strobe } = useStrobe();
  const stage = useRef<HTMLDivElement>(null);
  const lit = busy === "shoot";
  const aspect = ID_SIZES[size].w / ID_SIZES[size].h;

  useEffect(() => {
    gone.current = false;
    const t = setTimeout(() => {
      setBeauty(loadBeauty());
      setBusy(null); // 저장하고 갔다가 뒤로 돌아온 경우
    }, 0);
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

  /** 보정하고, 배경을 바꿀 수 있게 누끼를 땀 */
  const finish = async (photo: HTMLCanvasElement) => {
    await applyBeauty(photo, beauty).catch(() => {});
    const person = await cutOutPerson(photo, { body: true }).catch(() => undefined);
    if (gone.current) return;
    if (person === undefined) toast("배경을 바꾸지 못했어요. 찍은 배경 그대로 저장할 수 있어요.");
    else if (person === null) toast("사람을 찾지 못했어요. 얼굴을 점선에 맞춰 다시 찍어 주세요.");
    let face = null;
    if (person) {
      const [c, g] = makeCanvas(150, (150 * person.height) / person.width);
      g.drawImage(person, 0, 0, c.width, c.height);
      face = c.toDataURL();
    }
    setShot({ photo, person: person ?? null, face });
  };

  const shoot = async () => {
    setBusy("shoot");
    stage.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    for (let n = 3; n > 0; n--) {
      setCount(n);
      sfx.count(n);
      await new Promise((r) => setTimeout(r, 1000));
      if (gone.current) return;
    }
    setCount(null);
    try {
      const photo = await fire(() => camera.grabSharp(aspect, 826));
      if (!photo) throw new Error("camera");
      await finish(photo);
    } catch {
      toast("사진을 찍지 못했어요. 카메라를 확인해 주세요.");
    } finally {
      setBusy(null);
    }
  };

  const fromFile = async (f?: File) => {
    if (!f) return;
    setBusy("shoot");
    try {
      const [c, g] = makeCanvas(826, 826 / aspect);
      drawCover(g, await resizeFile(f, 2000), 0, 0, c.width, c.height);
      await finish(c);
    } catch {
      toast("이 사진은 열 수 없어요");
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
    if (giveShot(to, await result(shot))) backOver();
    else router.replace(SHOT_FOR[to].path);
  };

  const again = () => {
    setLast(shot);
    setShot(null);
    setPreview(null);
  };
  useBackStep(!!shot, again); // 배경 고르다 뒤로 가면 다시 카메라로

  return (
    <main className={cx("px-5", shot && "pb-8")}>
      <BoothHeader current="/booth/id" to={to} />
      {strobe}
      {last && !shot && !lit && (
        <div className="flex justify-center pb-2">
          <button onClick={() => setShot(last)} className="key key-sm h-11 px-4 text-[14px] font-semibold">
            방금 찍은 사진으로 돌아가기
          </button>
        </div>
      )}
      {/* 미리보기로 바뀌어도 카메라는 켜 둬야 '다시 찍기'가 바로 됨 */}
      <div ref={stage} className={cx("relative -mx-5 -mb-5", lit && "z-[42]", shot && "hidden")}>
        <div aria-hidden className="booth-room" data-on={lit || undefined} />
        <Digicam
          skin="id"
          aspect={aspect}
          shooting={lit}
          ready={camera.ready}
          shutterLabel="3초 뒤에 찍기"
          onShutter={shoot}
          onFlip={camera.flip}
          left={[{ label: "갤러리", icon: <LineImage />, onClick: () => file.current?.click() }]}
          right={[{ label: "뽀샵", icon: <LineFace />, href: "/booth/beauty", on: !isBeautyOff(beauty) }]}
          slide={{ label: "사진 크기", value: size, options: (Object.keys(ID_SIZES) as IdSize[]).map((s) => ({ id: s, label: ID_SIZES[s].label })), onChange: setSize }}
          rail={{
            list: (Object.keys(ID_BACKDROPS) as BackdropId[]).map((b) => (
              <button key={b} aria-label={`배경 ${ID_BACKDROPS[b].label}`} aria-pressed={backdrop === b} disabled={lit} onClick={() => setBackdrop(b)} className="p-[6px]">
                <span className={cx("tile block h-14 w-11", backdrop === b && "is-on")} style={{ background: backdropCss(b) }} />
              </button>
            )),
          }}
          osd={<span className="absolute inset-x-3 bottom-2 text-center">얼굴을 점선에 맞춰 주세요</span>}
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
                <Spinner light /> 누끼 따는 중<span className="px-6 text-center text-[12px] font-normal">처음 한 번은 조금 오래 걸려요</span>
              </span>
            )}
          </CameraView>
        </Digicam>
      </div>

      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          fromFile(e.target.files?.[0]).finally(() => (e.target.value = ""));
        }}
      />

      {shot && (
        <section className="id-screen">
          <h2>{shot.person ? "배경을 골라 주세요" : "사진이 나왔어요"}</h2>
          <div className="flex items-center justify-center px-5 pt-5" style={{ minHeight: "calc(33dvh + 20px)" }}>
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="완성된 증명사진 미리보기" className="id-photo" style={{ aspectRatio: form === "sheet" ? 152 / 102 : aspect, width: `min(100%, 33dvh * ${form === "sheet" ? 152 / 102 : aspect})` }} />
            ) : (
              <Spinner />
            )}
          </div>
          {shot.face && (
            <div role="radiogroup" aria-label="배경" className="flex gap-2.5 overflow-x-auto px-5 pt-5 pb-1 [scrollbar-width:none]">
              {(Object.keys(ID_BACKDROPS) as BackdropId[]).map((b) => (
                <button key={b} role="radio" aria-checked={backdrop === b} ref={backdrop === b ? toMiddle : undefined} onClick={() => setBackdrop(b)} className="id-pick">
                  <span style={{ aspectRatio: aspect, backgroundImage: `url(${shot.face}), ${backdropCss(b)}` }} />
                  {ID_BACKDROPS[b].label}
                </button>
              ))}
            </div>
          )}
          {!to && (
            <div className="space-y-2 px-5 pt-4">
              <Slot label="저장할 모양" value={form} options={[{ id: "sheet", label: "인화지 8장" }, { id: "single", label: "한 장" }]} onChange={setForm} />
              {form === "sheet" && <Slot label="인화지 안내문 언어" value={lang} options={(Object.keys(SHEET_TEXT) as SheetLang[]).map((k) => ({ id: k, label: SHEET_TEXT[k].label }))} onChange={setLang} />}
            </div>
          )}
        </section>
      )}

      {shot && (
        <div className="mt-5 flex gap-3">
          <Button variant="glass" className="flex-1" onClick={again} disabled={busy !== null}>
            다시 찍기
          </Button>
          <Button className="flex-[1.6]" onClick={to ? use : save} loading={busy === "save"}>
            {to ? `${SHOT_FOR[to].name}에 넣기` : "앨범에 저장"}
          </Button>
        </div>
      )}
      {!to && shot && (
        <p className="mt-3 text-center text-[12px] leading-relaxed text-sub">
          보정하거나 배경을 바꾼 사진은 여권이나 신분증 사진으로 못 쓸 수 있어요.
          <br />
          인화지는 10×15cm(4×6인치)로 실제 크기 인쇄해 주세요.
        </p>
      )}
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
