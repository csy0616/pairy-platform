"use client";

// 사진 한 장: 저장 · 스토리 크기 · 친구에게 · 숨기기/지우기
//   비공개 저장소라 찍은 사람과 같이 찍은 사람만 열림. 공개 링크는 만들지 않음

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { draftOf, forgetPhoto } from "@/lib/booth/draft";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { downloadBlob } from "@/lib/share";
import { fetchBlob, shareImage } from "@/lib/share-photo";
import { storyImage } from "@/lib/booth/compose";
import { kstDate } from "@/lib/date";
import { SafetyMenu, type SafetyTarget } from "@/components/SafetyMenu";
import { AttachToBook } from "@/components/book/AttachToBook";
import { Letter } from "@/components/fx/Letter";
import { shouldOpen } from "@/lib/letter";
import { letterSeen, markLetter, useLetterPrefs } from "@/lib/letter-store";
import type { Photo, Profile, Purpose } from "@/lib/types";
import { AvatarStack, Button, ConfirmSheet, ErrorState, Loading, TopBar, useToast } from "@/components/ui";

/** 받은 것의 이름 */
const GIFT: Partial<Record<Photo["kind"], string>> = { pocha: "포카를", student: "학생증 카드를", receipt: "꾸민 영수증을" };

function PhotoLoader() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useLoad(async () => {
    const photo = await api.getPhoto(id);
    if (!photo || photo.is_mine) return { photo, me: null, mine: null };
    // 받은 사진: 편지로 열지 정하려고 내 이름과 용도도 같이
    const me = await api.getMe();
    return { photo, me, mine: (await api.getProfile(me.friend_code).catch(() => null))?.purpose ?? null };
  }, [id]);
  if (loading) return <Loading />;
  if (error || !data?.photo)
    return (
      <>
        <TopBar back="/photos" title="사진" />
        <ErrorState message={error ?? "사진을 찾을 수 없어요. 지워졌거나 볼 수 없는 사진이에요."} onRetry={error ? () => reload() : undefined} />
      </>
    );
  return <View photo={data.photo} me={data.me} mine={data.mine} />;
}

function View({ photo, me, mine }: { photo: Photo; me: Profile | null; mine: Purpose | null }) {
  const router = useRouter();
  const toast = useToast();
  const isNew = useSearchParams().get("new") === "1";
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [safety, setSafety] = useState<SafetyTarget | null>(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null); // 아직 이 기기에 남은 꾸미던 것
  useEffect(() => {
    if (!photo.is_mine || photo.kind !== "booth") return;
    draftOf(photo.id).then(setDraft).catch(() => {});
  }, [photo]);
  const canBind = photo.kind === "booth" || photo.kind === "id"; // 포카 · 학생증 · 영수증은 저절로 들어감
  const [bound, setBound] = useState(false);
  useEffect(() => {
    if (!canBind) return;
    api.listBinderPhotos().then((l) => setBound(l.some((p) => p.id === photo.id))).catch(() => {});
  }, [canBind, photo.id]);
  const others = photo.people.slice(1);
  const sender = photo.people[0];
  const prefs = useLetterPrefs();
  const [letter, setLetter] = useState(() => !!me && shouldOpen({ prefs, mine, from: null, seen: letterSeen(`photo:${photo.id}`) }));
  const closeLetter = () => {
    markLetter(`photo:${photo.id}`);
    setLetter(false);
  };
  const file = `pairy-${kstDate(new Date(photo.created_at))}-${photo.id.slice(0, 4)}`;

  const run = (key: string, fn: () => Promise<string | void>) => async () => {
    setBusy(key);
    try {
      const msg = await fn();
      if (msg) toast(msg);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const save = run("save", async () => {
    downloadBlob(await fetchBlob(photo.url), `${file}.jpg`);
    return "사진을 저장했어요";
  });
  const story = run("story", async () => {
    const r = await shareImage(await storyImage(photo.url), `${file}-story.jpg`);
    return r === "saved" ? "스토리 크기로 저장했어요" : undefined;
  });
  const send = run("send", async () => {
    const r = await shareImage(await fetchBlob(photo.url), `${file}.jpg`, "Pairy에서 같이 찍었어요");
    return r === "saved" ? "사진을 저장했어요. 메신저에서 보내 주세요." : undefined;
  });
  const original = run("original", async () => {
    const url = await api.getOriginalUrl(photo.id);
    if (!url) return "원본을 찾을 수 없어요";
    downloadBlob(await fetchBlob(url), `${file}-original.jpg`);
    return "꾸미기 전 원본을 저장했어요";
  });
  const toCard = run("card", async () => {
    await api.setCardStyle({ photoId: photo.id });
    router.push("/card");
    return "내 명함 앞면에 넣었어요";
  });
  const bind = run("bind", async () => {
    await api.putInBinder(photo.id, !bound);
    if (!bound) return router.push(`/binder?strip=${photo.id}`);
    setBound(false);
    return "바인더에서 뺐어요";
  });
  const remove = run("remove", async () => {
    if (photo.is_mine) {
      await api.deletePhoto(photo.id);
      await forgetPhoto(photo.id);
    } else await api.hidePhoto(photo.id, true);
    router.replace("/photos");
    return photo.is_mine ? "사진을 지웠어요" : "내 앨범에서 숨겼어요";
  });

  return (
    <main className="px-5 pb-8">
      {letter && me && (
        <Letter from={{ id: sender.user_id, name: sender.nickname }} to={me.nickname} title="With love" text={`${sender.nickname}님이 ${GIFT[photo.kind] ?? "같이 찍은 사진을"} 보냈어요`} action="크게 보기" onDone={closeLetter}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt="" className="rotate-[-3deg] rounded-[3px] border-[5px] border-[#fff] shadow-[0_5px_12px_rgb(40_16_28/0.3)]" style={{ width: photo.width > photo.height ? "72%" : "46%", aspectRatio: photo.width / photo.height }} />
        </Letter>
      )}
      <TopBar back title={isNew ? "완성했어요" : "사진"} className="-mx-5" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.url} alt={`${photo.people.map((p) => p.nickname).join(", ")} 사진`} className="mx-auto max-h-[54dvh] rounded-[10px] shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)]" style={{ aspectRatio: photo.width / photo.height }} />

      <div className="mt-5 flex items-center justify-center gap-3">
        <AvatarStack people={photo.people} size={34} />
        <p className="text-[14px] text-sub">
          {others.length && isNew ? `${photo.people.map((p) => p.nickname).join(" · ")} 앨범에 저장됐어요` : `${photo.people.map((p) => p.nickname).join(" · ")} · ${kstDate(new Date(photo.created_at)).replaceAll("-", ".")}`}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2.5">
        <Button size="md" variant="glass" className="px-0" onClick={save} loading={busy === "save"} disabled={!!busy}>
          사진 저장
        </Button>
        <Button size="md" variant="glass" className="px-0" onClick={story} loading={busy === "story"} disabled={!!busy}>
          스토리 크기
        </Button>
        <Button size="md" variant="glass" className="px-0" onClick={send} loading={busy === "send"} disabled={!!busy}>
          친구에게
        </Button>
      </div>
      <Button className="mt-3" variant="glass" onClick={() => setBookOpen(true)} disabled={!!busy}>
        그룹 스티커북에 붙이기
      </Button>
      {canBind && (
        <Button className="mt-3" variant="glass" onClick={bind} loading={busy === "bind"} disabled={!!busy}>
          {bound ? "바인더에서 빼기" : "바인더에 끼우기"}
        </Button>
      )}
      {photo.kind !== "diary" && (
        <Button className="mt-3" variant="glass" href={`/binder/diary?photo=${photo.id}`}>
          다이어리에 붙이기
        </Button>
      )}
      {photo.is_mine && (
        <Button className="mt-3" variant="glass" href={`/post/new?photo=${photo.id}`}>
          피드에 올리기
        </Button>
      )}
      {photo.is_mine && (photo.kind === "booth" || photo.kind === "id") && (
        <Button className="mt-3" variant="glass" onClick={() => setCardOpen(true)} disabled={!!busy}>
          포카 명함 대표 사진으로
        </Button>
      )}
      {draft && (
        <Button className="mt-3" variant="glass" href={`/booth/${draft}/edit`}>
          이어서 꾸미기
        </Button>
      )}
      {photo.kind === "booth" && (
        <Button className="mt-3" href="/booth">
          한 번 더 찍기
        </Button>
      )}

      <div className="mt-5 flex justify-center gap-6 text-[13px] text-sub">
        {photo.is_mine && photo.has_original && (
          <button onClick={original} disabled={!!busy} className="py-2 underline underline-offset-4">
            원본 저장
          </button>
        )}
        {!photo.is_mine && (
          <button onClick={() => setSafety({ userId: photo.owner_id, nickname: photo.people[0].nickname, kind: "photo", contentId: photo.id })} className="py-2 underline underline-offset-4">
            신고 · 차단
          </button>
        )}
        <button onClick={() => setConfirm(true)} disabled={!!busy} className="py-2 underline underline-offset-4">
          {photo.is_mine ? "사진 지우기" : "내 앨범에서 숨기기"}
        </button>
      </div>
      <SafetyMenu target={safety} onClose={() => setSafety(null)} onBlocked={() => router.replace("/photos")} />
      <AttachToBook open={bookOpen} photo={photo} onClose={() => setBookOpen(false)} />
      <ConfirmSheet
        open={cardOpen}
        title="명함 대표 사진으로 쓸까요?"
        desc={`내 명함을 여는 사람은 누구나 이 사진을 보게 돼요.${others.length ? " 같이 찍은 친구에게 먼저 물어봐 주세요." : ""}`}
        confirmLabel="명함에 넣기"
        loading={busy === "card"}
        onConfirm={toCard}
        onClose={() => setCardOpen(false)}
      />
      <ConfirmSheet
        open={confirm}
        title={photo.is_mine ? "사진을 지울까요?" : "내 앨범에서 숨길까요?"}
        desc={photo.is_mine ? (others.length ? "같이 찍은 친구의 앨범에서도 사라지고, 되돌릴 수 없어요." : "지우면 되돌릴 수 없어요.") : "찍은 친구의 앨범에는 그대로 남아 있어요."}
        confirmLabel={photo.is_mine ? "지우기" : "숨기기"}
        danger={photo.is_mine}
        loading={busy === "remove"}
        onConfirm={remove}
        onClose={() => setConfirm(false)}
      />
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PhotoLoader />
    </Suspense>
  );
}
