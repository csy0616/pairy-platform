"use client";

// 포카 만들기 (55×85mm): 사진 · 프레임 · 홀로 코팅 · 앞/뒷면 -> 앨범(바인더)에 넣거나 내 명함으로

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { kstDate } from "@/lib/date";
import { cardUrl } from "@/lib/format";
import { useHistory } from "@/lib/history";
import { useLoad } from "@/lib/hooks";
import { canvasBlob, drawCover, makeCanvas } from "@/lib/image";
import { leaveForShot, takeShot } from "@/lib/booth/handoff";
import { EMPTY_DECO, actOn, drawDeco, type Deco } from "@/lib/booth/deco";
import type { FrontColor, FrontId } from "@/lib/booth/front";
import { POCHA, pochaBack, pochaFront } from "@/lib/booth/pocha";
import type { PatternId } from "@/lib/booth/patterns";
import type { Card } from "@/lib/types";
import { Button, ErrorState, Loading, Sheet, Spinner, Toggle, TopBar, cx, useToast } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { BoothTabs } from "@/components/booth/BoothTabs";
import { DecoBoard, DecoBody, decoLabel } from "@/components/booth/DecoBoard";
import { DEFAULT_PEN, DecoTools } from "@/components/booth/DecoTools";
import { FrontPicker } from "@/components/booth/FramePanel";
import { Machine } from "@/components/booth/Machine";
import { PatternPicker } from "@/components/booth/PatternPicker";
import { PhotoSource } from "@/components/booth/PhotoSource";

export default function PochaPage() {
  const { data, error, loading, reload } = useLoad(() => api.getMyCard());
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />;
  return <Maker me={data} />;
}

type Look = { photo: HTMLCanvasElement | null; front: FrontId; frontColor: FrontColor; frame: PatternId; deco: Deco };
type Kept = Look & { holo: boolean; name: string; line: string };

function Maker({ me }: { me: Card }) {
  const router = useRouter();
  const toast = useToast();
  const [look, setLook] = useState<Look>({ photo: null, front: "none", frontColor: "pink", frame: "white", deco: EMPTY_DECO });
  const [tool, setTool] = useState("front");
  const [pen, setPen] = useState(DEFAULT_PEN);
  const [selected, setSelected] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [holo, setHolo] = useState(false);
  const [name, setName] = useState("");
  const [line, setLine] = useState(kstDate().replaceAll("-", "."));
  const [side, setSide] = useState<"front" | "back">("front");
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "album" | "card">(null);

  const { photo, front, frontColor, frame, deco } = look;
  const history = useHistory(look, (t) => {
    setLook(t);
    setSelected(null);
  });
  /** 되돌릴 수 있게 바꾸기 (끌어서 옮기는 건 빼고) */
  const change = (next: Partial<Look>) => {
    history.push();
    setLook({ ...look, ...next });
    setSide("front");
  };

  // 사진을 찍으러 갔다 돌아오면 만들던 포카에 이어서
  useEffect(() => {
    const t = setTimeout(() => {
      const back = takeShot<Kept>("pocha");
      if (!back) return;
      if (back.state) {
        const { front, frontColor, frame, deco, photo } = back.state;
        setLook({ photo: back.shot ?? photo, front, frontColor, frame, deco });
        setHolo(back.state.holo);
        setName(back.state.name);
        setLine(back.state.line);
      } else if (back.shot) setLook((l) => ({ ...l, photo: back.shot }));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!photo) return;
    let alive = true;
    const make = side === "front" ? pochaFront({ photo, frame, front, frontColor, name, line, holo }) : pochaBack(frame, cardUrl(me.friend_code, "qr"), name, me.friend_code);
    make.then((c) => alive && setPreview(c.toDataURL("image/jpeg", 0.8)));
    return () => {
      alive = false;
    };
  }, [photo, frame, front, frontColor, name, line, holo, side, me.friend_code]);

  const save = async (to: "album" | "card") => {
    if (!photo) return;
    setBusy(to);
    try {
      if (to === "album") {
        const c = await pochaFront({ photo, frame, front, frontColor, name, line, holo });
        await drawDeco(c.getContext("2d")!, deco, c.width, c.height);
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

  const source = <PhotoSource open={picking} onClose={() => setPicking(false)} onPick={(p) => (photo ? change({ photo: p }) : setLook({ ...look, photo: p }))} studio={{ to: "pocha", leave: () => leaveForShot("pocha", { ...look, holo, name, line } satisfies Kept) }} />;

  if (!photo)
    return (
      <main className="px-5 pb-8">
        <TopBar
          back="/home"
          title="포카 만들기"
          className="-mx-5"
          right={
            <Link href="/binder" className="px-1 text-[15px] underline underline-offset-4">
              바인더
            </Link>
          }
        />
        <BoothTabs current="/booth/pocha" />
        <div className="deck -mx-5 mt-2 flex justify-center py-10">
          <button onClick={() => setPicking(true)} className="flex flex-col rounded-[10px] bg-[#fff] p-[14px] text-[#1f1a22] shadow-[0_0_0_1px_rgb(28_28_34/0.1),0_10px_18px_-6px_rgb(28_28_34/0.4)]" style={{ height: "46dvh", aspectRatio: "55/85" }}>
            <span className="flex w-full flex-1 flex-col items-center justify-center gap-3 rounded-[4px] bg-[#ececef] text-[16px] font-semibold">
              <IconPlus size={28} />
              사진 고르기
            </span>
            <span aria-hidden className="mt-3.5 mb-1 h-2 w-1/2 self-center rounded-full bg-[#ececef]" />
          </button>
        </div>
        <p className="mt-5 text-center text-[14px] text-sub">사진을 고르면 바로 포카가 돼요</p>
        {source}
      </main>
    );

  return (
    <Machine
      back="/home"
      title="포카 만들기"
      ready={!!preview}
      saving={busy !== null}
      onDone={() => setFinishing(true)}
      aspect={POCHA.w / POCHA.h}
      stage={
        <DecoBoard
          items={side === "front" ? deco.items : []}
          strokes={side === "front" ? deco.strokes : []}
          aspect={POCHA.w / POCHA.h}
          selected={selected}
          onSelect={setSelected}
          onMove={(id, p) => setLook((l) => ({ ...l, deco: { ...l.deco, items: l.deco.items.map((i) => (i.id === id ? { ...i, ...p } : i)) } }))}
          onRemove={(id) => change({ deco: { ...deco, items: deco.items.filter((i) => i.id !== id) } })}
          render={(i) => <DecoBody item={i} />}
          label={decoLabel}
          pen={tool === "pen" && side === "front" ? { ...pen, onStroke: (s) => change({ deco: { ...deco, strokes: [...deco.strokes, s] } }) } : null}
          background={
            preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt={side === "front" ? "포카 앞면 미리보기" : "포카 뒷면 미리보기"} draggable={false} className="absolute inset-0 size-full" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <Spinner />
              </div>
            )
          }
        />
      }
      history={history}
      picked={
        selected && deco.items.some((i) => i.id === selected)
          ? (act) => {
              const r = actOn(deco.items, selected, act);
              change({ deco: { ...deco, items: r.items } });
              setSelected(r.selected);
            }
          : null
      }
      clear={
        deco.items.length || deco.strokes.length
          ? () => {
              change({ deco: EMPTY_DECO });
              setSelected(null);
              toast("모두 지웠어요. 되돌리기로 돌아올 수 있어요");
            }
          : null
      }
      strip={
        <div className="flex gap-1.5">
          <button onClick={() => setPicking(true)} className="key key-sm h-11 px-3 text-[13px] font-semibold whitespace-nowrap">
            사진 바꾸기
          </button>
          <div role="radiogroup" aria-label="보는 면" className="flex gap-1">
            {(["front", "back"] as const).map((s) => (
              <button key={s} role="radio" aria-checked={side === s} onClick={() => setSide(s)} className={cx("key-sm h-11 px-2.5 text-[13px] font-semibold", side === s ? "grad-primary key-down" : "key")}>
                {s === "front" ? "앞면" : "뒷면"}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <DecoTools
        deco={deco}
        setDeco={(d) => change({ deco: d })}
        tool={tool}
        setTool={setTool}
        pen={pen}
        setPen={setPen}
        onAdded={setSelected}
        lead={[
          { id: "front", label: "프레임", body: <FrontPicker value={look} aspect={3 / 4} onChange={change} /> },
          { id: "paper", label: "종이", body: <PatternPicker value={frame} onChange={(f) => change({ frame: f })} /> },
          {
            id: "name",
            label: "이름과 코팅",
            body: (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="이름" value={name} max={14} onChange={setName} />
                  <Field label="한 줄" value={line} max={24} onChange={setLine} />
                </div>
                <div className="flex items-center justify-between text-[15px] font-semibold">
                  홀로 코팅
                  <Toggle label="홀로 코팅" checked={holo} onChange={setHolo} />
                </div>
              </div>
            ),
          },
        ]}
      />
      <Sheet open={finishing} onClose={() => setFinishing(false)}>
        <h2 className="text-[22px] font-bold">어디에 넣을까요?</h2>
        <div className="mt-5 space-y-2.5">
          <Button onClick={() => save("album")} loading={busy === "album"} disabled={!!busy}>
            바인더에 넣기
          </Button>
          <Button variant="glass" onClick={() => save("card")} loading={busy === "card"} disabled={!!busy}>
            내 명함 사진으로 쓰기
          </Button>
        </div>
        <p className="mt-3 mb-2 text-center text-[13px] text-sub">명함에는 꾸미기 전 사진만 들어가요. 명함을 여는 사람이 볼 수 있어요</p>
      </Sheet>
      {source}
    </Machine>
  );
}

function Field({ label, value, max, onChange }: { label: string; value: string; max: number; onChange: (v: string) => void }) {
  return (
    <label className="block text-[13px] font-semibold">
      {label}
      <input value={value} maxLength={max} placeholder="비우면 안 나와요" onChange={(e) => onChange(e.target.value)} className="field h-11 w-full text-[16px]" />
    </label>
  );
}
