"use client";

// 포카 만들기 (55×85mm): 사진 · 프레임 · 홀로 코팅 · 앞/뒷면 -> 앨범(바인더)에 넣거나 내 명함으로

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { kstDate } from "@/lib/date";
import { cardUrl } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { canvasBlob, drawCover, makeCanvas } from "@/lib/image";
import { leaveForShot, takeShot } from "@/lib/booth/handoff";
import { POCHA, pochaBack, pochaFront } from "@/lib/booth/pocha";
import type { PatternId } from "@/lib/booth/patterns";
import type { Card } from "@/lib/types";
import { Button, ErrorState, Loading, Spinner, Toggle, TopBar, cx, useToast } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { BoothTabs } from "@/components/booth/BoothTabs";
import { PatternPicker } from "@/components/booth/PatternPicker";
import { PhotoSource } from "@/components/booth/PhotoSource";

const FRAMES: PatternId[] = ["crystal", "leopard", "pinkbubble", "lavbubble", "aurora", "pearl", "plaid", "pinkzebra", "zebra", "piano", "chocodot", "rosedot", "mintdot", "pinkcheck", "angel", "starnight", "black", "white"];

export default function PochaPage() {
  const { data, error, loading, reload } = useLoad(() => api.getMyCard());
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />;
  return <Maker me={data} />;
}

type Kept = { photo: HTMLCanvasElement | null; frame: PatternId; holo: boolean; name: string; line: string };

function Maker({ me }: { me: Card }) {
  const router = useRouter();
  const toast = useToast();
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [frame, setFrame] = useState<PatternId>("crystal");
  const [holo, setHolo] = useState(true);
  const [name, setName] = useState("");
  const [line, setLine] = useState(kstDate().replaceAll("-", "."));
  const [side, setSide] = useState<"front" | "back">("front");
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "album" | "card">(null);

  // 사진을 찍으러 갔다 돌아오면 만들던 포카에 이어서
  useEffect(() => {
    const t = setTimeout(() => {
      const back = takeShot<Kept>("pocha");
      if (!back) return;
      if (back.state) {
        setFrame(back.state.frame);
        setHolo(back.state.holo);
        setName(back.state.name);
        setLine(back.state.line);
      }
      setPhoto(back.shot ?? back.state?.photo ?? null);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!photo) return;
    let alive = true;
    const make = side === "front" ? pochaFront({ photo, frame, name, line, holo }) : pochaBack(frame, cardUrl(me.friend_code, "qr"), name, me.friend_code);
    make.then((c) => alive && setPreview(c.toDataURL("image/jpeg", 0.8)));
    return () => {
      alive = false;
    };
  }, [photo, frame, name, line, holo, side, me.friend_code]);

  const save = async (to: "album" | "card") => {
    if (!photo) return;
    setBusy(to);
    try {
      if (to === "album") {
        const c = await pochaFront({ photo, frame, name, line, holo });
        const p = await api.savePhoto({ blob: await canvasBlob(c, "image/jpeg", 0.92), kind: "pocha", width: c.width, height: c.height });
        router.push(`/binder?new=${p.id}`);
      } else {
        // 명함은 이름 · 태그를 따로 얹으므로 사진만 55:85 로 잘라 넣음
        const [c, g] = makeCanvas(POCHA.w, POCHA.h);
        drawCover(g, photo, 0, 0, c.width, c.height);
        const p = await api.savePhoto({ blob: await canvasBlob(c, "image/jpeg", 0.9), kind: "pocha", width: c.width, height: c.height });
        await api.setCardStyle({ photoId: p.id, theme: holo ? "holo" : undefined });
        toast("내 명함 앞면에 넣었어요");
        router.push("/card");
      }
    } catch (e) {
      toast(errorMessage(e));
      setBusy(null);
    }
  };

  return (
    <main className="px-5 pb-8">
      <TopBar
        back="/home"
        title="포카 만들기"
        className="-mx-5"
        right={
          <Link href="/binder" className="px-1 text-[15px] font-bold text-violet">
            바인더
          </Link>
        }
      />
      <BoothTabs current="/booth/pocha" />

      <button
        onClick={() => setPicking(true)}
        aria-label={photo ? "사진 바꾸기" : "사진 고르기"}
        className={cx("mx-auto flex items-center justify-center overflow-hidden rounded-[14px]", photo ? "shadow-[0_18px_36px_-16px_rgb(0_0_0/0.45)]" : "border-2 border-dashed border-ink/25 bg-ink/5")}
        style={{ height: "42dvh", aspectRatio: "55/85" }}
      >
        {!photo ? (
          <span className="flex flex-col items-center gap-2 text-[15px] font-bold text-sub">
            <IconPlus size={30} />
            사진 고르기
          </span>
        ) : preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={side === "front" ? "포카 앞면 미리보기" : "포카 뒷면 미리보기"} className="size-full" />
        ) : (
          <Spinner />
        )}
      </button>

      <div className="mt-4 flex items-center justify-between">
        <div className="glass flex rounded-full p-1">
          {(["front", "back"] as const).map((s) => (
            <button key={s} aria-pressed={side === s} disabled={!photo} onClick={() => setSide(s)} className={cx("h-9 rounded-full px-4 text-[13px] font-bold", side === s ? "bg-ink/10" : "text-sub")}>
              {s === "front" ? "앞면" : "뒷면 · QR"}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-2.5 text-[14px] font-bold">
          홀로 코팅 <Toggle label="홀로 코팅" checked={holo} onChange={setHolo} />
        </span>
      </div>

      <h2 className="mt-5 mb-1 text-[15px] font-bold">프레임</h2>
      <PatternPicker ids={FRAMES} value={frame} onChange={setFrame} />

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Field label="이름" hint="비워 두면 안 나와요" value={name} max={14} onChange={setName} />
        <Field label="한 줄" hint="비워 두면 안 나와요" value={line} max={24} onChange={setLine} />
      </div>

      <div className="mt-5 flex gap-3">
        <Button variant="glass" className="flex-1" onClick={() => save("card")} loading={busy === "card"} disabled={!photo || !!busy}>
          내 명함으로
        </Button>
        <Button className="flex-1" onClick={() => save("album")} loading={busy === "album"} disabled={!photo || !!busy}>
          바인더에 넣기
        </Button>
      </div>
      <p className="mt-3 text-center text-[12px] text-sub">명함에 넣은 사진은 내 명함을 여는 사람이 볼 수 있어요</p>
      <PhotoSource open={picking} onClose={() => setPicking(false)} onPick={setPhoto} studio={{ to: "pocha", leave: () => leaveForShot("pocha", { photo, frame, holo, name, line } satisfies Kept) }} />
    </main>
  );
}

function Field({ label, hint, value, max, onChange }: { label: string; hint: string; value: string; max: number; onChange: (v: string) => void }) {
  return (
    <label className="block text-[13px] font-bold">
      {label}
      <input value={value} maxLength={max} placeholder={hint} onChange={(e) => onChange(e.target.value)} className="glass mt-1.5 h-12 w-full rounded-[14px] px-3.5 text-[16px] font-medium outline-none focus:border-(--t-accent)" />
    </label>
  );
}
