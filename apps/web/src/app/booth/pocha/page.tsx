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
import { keepPocha, loadPocha } from "@/lib/booth/pocha-draft";
import { EMPTY_DECO, actOn, drawDeco, type Deco } from "@/lib/booth/deco";
import { sayDeco } from "@/lib/booth/deco-say";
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

type Look = { photo: HTMLCanvasElement | null; front: FrontId; frontColor: FrontColor; frame: PatternId; deco: Deco; holo: boolean; name: string; line: string };
const newLook = (): Look => ({ holo: false, name: "", line: kstDate().replaceAll("-", "."), photo: null, front: "none", frontColor: "pink", frame: "white", deco: EMPTY_DECO });
const say = (a: Look, b: Look) =>
  a.photo !== b.photo
    ? "사진 바꾸기"
    : a.front !== b.front || a.frontColor !== b.frontColor
      ? "프레임 바꾸기"
      : a.frame !== b.frame
        ? "종이 바꾸기"
        : a.holo !== b.holo
          ? b.holo ? "홀로 코팅 입히기" : "홀로 코팅 빼기"
          : a.name !== b.name || a.line !== b.line
            ? "이름과 한 줄 쓰기"
            : (sayDeco(a.deco, b.deco) ?? "꾸미기");

/** 사진 고르기와 꾸미기를 주소로 나눔 (?edit=1). 폰의 뒤로 가기도 홈이 아니라 앞 단계로 가게 */
const PATH = "/booth/pocha";
const inEdit = () => new URLSearchParams(window.location.search).has("edit");

function Maker({ me }: { me: Card }) {
  const router = useRouter();
  const toast = useToast();
  const [look, setLook] = useState(newLook);
  const [editing, setEditing] = useState(false);
  const [tool, setTool] = useState("front");
  const [pen, setPen] = useState(DEFAULT_PEN);
  const [selected, setSelected] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [side, setSide] = useState<"front" | "back">("front");
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "album" | "card">(null);

  const { photo, front, frontColor, frame, deco, holo, name, line } = look;
  const history = useHistory(look, (t) => {
    setLook(t);
    setSelected(null);
  }, say);
  /** 되돌릴 수 있게 바꾸기 */
  const change = (next: Partial<Look>, key?: string) => {
    history.push(key);
    setLook({ ...look, ...next });
    setSide("front");
  };

  const enter = () => {
    if (!inEdit()) window.history.pushState({ pocha: true }, "", `${PATH}?edit=1`);
    setEditing(true);
  };
  /** 꾸미던 것은 그대로 두고 사진 고르기로 */
  const leave = () => {
    if (window.history.state?.pocha) return window.history.back();
    window.history.replaceState(null, "", PATH);
    setEditing(false);
  };
  /** 새 사진으로 처음부터 */
  const startWith = (p: HTMLCanvasElement) => {
    setLook({ ...newLook(), photo: p });
    history.reset();
    setSelected(null);
    setSide("front");
    enter();
  };

  // 찍으러 갔다 왔으면 찍은 사진을 넣고, 아니면 만들던 포카를 이어서
  useEffect(() => {
    let alive = true;
    const open = (k: Look, edit: boolean) => {
      setLook({ ...newLook(), ...k });
      if (edit) enter();
    };
    const t = setTimeout(async () => {
      setBusy(null); // 저장하고 갔다가 뒤로 돌아온 경우
      setFinishing(false);
      const back = takeShot<Look>("pocha");
      if (back?.shot) {
        if (back.state) open({ ...back.state, photo: back.shot }, true);
        else startWith(back.shot);
        return;
      }
      const kept = back?.state ?? (await loadPocha<Look>(me.friend_code));
      if (!alive) return;
      if (kept?.photo) open(kept, inEdit());
      else if (inEdit()) window.history.replaceState(null, "", PATH);
    }, 0);
    const pop = () => window.location.pathname === PATH && setEditing(inEdit());
    window.addEventListener("popstate", pop);
    return () => {
      alive = false;
      clearTimeout(t);
      window.removeEventListener("popstate", pop);
    };
    // 화면에 들어올 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (photo) keepPocha(me.friend_code, { photo, front, frontColor, frame, deco, holo, name, line } satisfies Look);
  }, [photo, front, frontColor, frame, deco, holo, name, line, me.friend_code]);

  const thumb = !editing && side === "front" ? deco : null; // 이어서 꾸미기 그림에는 꾸민 것까지
  useEffect(() => {
    if (!photo) return;
    let alive = true;
    const make = side === "front" ? pochaFront({ photo, frame, front, frontColor, name, line, holo }) : pochaBack(frame, cardUrl(me.friend_code, "qr"), name, me.friend_code);
    make.then(async (c) => {
      if (thumb) await drawDeco(c.getContext("2d")!, thumb, c.width, c.height);
      if (alive) setPreview(c.toDataURL("image/jpeg", 0.8));
    });
    return () => {
      alive = false;
    };
  }, [photo, frame, front, frontColor, name, line, holo, side, me.friend_code, thumb]);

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

  const source = (
    <PhotoSource
      open={picking}
      onClose={() => setPicking(false)}
      onPick={(p) => (editing ? change({ photo: p }) : startWith(p))}
      studio={{ to: "pocha", leave: () => leaveForShot("pocha", editing ? look : null) }}
    />
  );

  if (!photo || !editing)
    return (
      <main className="px-5 pb-8">
        <TopBar
          back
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
          {photo ? (
            <button aria-label="이어서 꾸미기" onClick={enter} className="overflow-hidden rounded-[10px] bg-[#fff] shadow-[0_0_0_1px_rgb(28_28_34/0.1),0_10px_18px_-6px_rgb(28_28_34/0.4)]" style={{ height: "46dvh", aspectRatio: "55/85" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {preview ? <img src={preview} alt="만들던 포카" className="size-full" /> : <Spinner />}
            </button>
          ) : (
            <button onClick={() => setPicking(true)} className="flex flex-col rounded-[10px] bg-[#fff] p-[14px] text-[#1f1a22] shadow-[0_0_0_1px_rgb(28_28_34/0.1),0_10px_18px_-6px_rgb(28_28_34/0.4)]" style={{ height: "46dvh", aspectRatio: "55/85" }}>
              <span className="flex w-full flex-1 flex-col items-center justify-center gap-3 rounded-[4px] bg-[#ececef] text-[16px] font-semibold">
                <IconPlus size={28} />
                사진 고르기
              </span>
              <span aria-hidden className="mt-3.5 mb-1 h-2 w-1/2 self-center rounded-full bg-[#ececef]" />
            </button>
          )}
        </div>
        {photo ? (
          <div className="mt-5 space-y-2.5">
            <Button onClick={enter}>이어서 꾸미기</Button>
            <Button variant="glass" onClick={() => setPicking(true)}>
              새 사진으로 만들기
            </Button>
          </div>
        ) : (
          <p className="mt-5 text-center text-[14px] text-sub">사진을 고르면 바로 포카가 돼요</p>
        )}
        {source}
      </main>
    );

  return (
    <Machine
      back={leave}
      inner={selected ? () => setSelected(null) : null}
      exit="사진 고르기로 돌아가기"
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
          onMove={(id, p) => {
            history.push(`move ${id}`);
            setLook((l) => ({ ...l, deco: { ...l.deco, items: l.deco.items.map((i) => (i.id === id ? { ...i, ...p } : i)) } }));
          }}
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
                  <Field label="이름" value={name} max={14} onChange={(name) => change({ name }, "name")} />
                  <Field label="한 줄" value={line} max={24} onChange={(line) => change({ line }, "line")} />
                </div>
                <div className="flex items-center justify-between text-[15px] font-semibold">
                  홀로 코팅
                  <Toggle label="홀로 코팅" checked={holo} onChange={(holo) => change({ holo })} />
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
