"use client";

// 03_card_received_1 명함 수신 (새 친구를 만났어요)
//
//  주소: /card/<친구 번호>?source=nfc|qr|link
//    NFC 태그 · QR · 링크로 열림 -> 상대 명함을 먼저 보여 주고 '친구로 추가'
//    - 내 번호면 내 명함(/card)으로
//    - 이미 친구면 '이미 친구예요'
//    - 친구로 추가 후 '팸에 초대하기' -> /fam/new?with=<상대 id> (팸 만들기에서 미리 선택됨)

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { toApiError } from "@/lib/errors";
import { vibrate } from "@/lib/device";
import { Button, ErrorState, Loading, useToast } from "@/components/ui";
import { IconCamera } from "@/components/icons";
import { SafetyMenu, type SafetyTarget } from "@/components/SafetyMenu";
import { PochaCard, PochaFront } from "@/components/PochaCard";
import { MeetFx } from "@/components/fx/Fairy";
import { Letter } from "@/components/fx/Letter";
import { shouldOpen } from "@/lib/letter";
import { letterSeen, markLetter, useLetterPrefs } from "@/lib/letter-store";
import { CardView } from "@/components/CardView";
import type { Card, FriendSource, Profile, Purpose, SocialProfile } from "@/lib/types";
import { Portfolio } from "@/components/social/Portfolio";

const SOURCE_TEXT: Record<string, string> = { nfc: "NFC로 명함을 받았어요", qr: "QR로 명함을 받았어요", link: "링크로 명함을 받았어요" };

function Received() {
  const router = useRouter();
  const { code: raw } = useParams<{ code: string }>();
  const code = (raw ?? "").toUpperCase();
  const sourceParam = useSearchParams().get("source") ?? "";
  const source: FriendSource = sourceParam === "nfc" ? "nfc" : "code";

  const { data, error, loading, reload } = useLoad(async () => {
    const [card, me, friends, profile] = await Promise.all([api.getCard(code), api.getMe(), api.listFriends(), api.getProfile(code).catch(() => null)]);
    const friend = card ? friends.find((f) => f.friend_id === card.id) : undefined;
    // 상대가 나에게 보낸 요청(pending, 받은 쪽)은 '친구로 추가'를 누르면 바로 수락되므로 아직 친구 아님으로 봄
    const friendStatus = !friend ? null : friend.status === "pending" && !friend.is_outgoing ? null : friend.status;
    const mine = friend?.status === "accepted" ? null : ((await api.getProfile(me.friend_code).catch(() => null))?.purpose ?? null);
    return { card, me, profile, mine, isMe: me.friend_code === code, friendStatus };
  }, [code]);

  // 내 명함 주소를 열었으면 내 명함 화면으로
  useEffect(() => {
    if (data?.isMe) router.replace("/card");
  }, [data?.isMe, router]);

  if (!/^[A-Z0-9]{6}$/.test(code)) return <ErrorState message="명함 주소가 올바르지 않아요." />;
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "명함을 불러오지 못했어요."} onRetry={() => reload()} />;
  if (!data.card) return <ErrorState message="이 번호의 명함을 찾을 수 없어요." />;
  if (data.isMe) return <Loading />;
  return <View me={data.me} mine={data.mine} profile={data.profile} card={data.card} source={source} sourceText={SOURCE_TEXT[sourceParam] ?? "명함을 받았어요"} initialStatus={data.friendStatus} />;
}

function View({
  me,
  mine,
  profile,
  card,
  source,
  sourceText,
  initialStatus,
}: {
  me: Profile;
  /** 내 페어리 용도 */
  mine: Purpose | null;
  profile: SocialProfile | null;
  card: Card;
  source: FriendSource;
  sourceText: string;
  initialStatus: "pending" | "accepted" | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [status, setStatus] = useState(initialStatus);
  const [safety, setSafety] = useState<SafetyTarget | null>(null);
  const [folio, setFolio] = useState(false);
  const closeFolio = useCallback(() => setFolio(false), []);
  const works = profile?.posts.filter((p) => p.kind === "work") ?? [];
  const pro = profile?.purpose === "portfolio";
  const [adding, setAdding] = useState(false);
  const [meeting, setMeeting] = useState(source === "nfc"); // 키링끼리 닿으면 먼저 페어리가 만나는 장면
  const prefs = useLetterPrefs();
  const [letter, setLetter] = useState(() => initialStatus !== "accepted" && shouldOpen({ prefs, mine, from: profile?.purpose ?? null, seen: letterSeen(`card:${card.id}`) }));
  const closeLetter = () => {
    markLetter(`card:${card.id}`);
    setLetter(false);
  };

  const add = async (thenInvite = false) => {
    setAdding(true);
    try {
      const r = await api.sendFriendRequest(card.friend_code, source);
      setStatus(r.status);
      vibrate(60);
      toast(r.status === "accepted" ? `${card.nickname}님과 친구가 됐어요` : "친구 요청을 보냈어요");
      // 팸 초대는 친구만 고를 수 있으므로 바로 친구가 됐을 때만 이동 (NFC로 만나면 바로 친구)
      if (thenInvite && r.status === "accepted") router.push(`/fam/new?with=${card.id}`);
    } catch (e) {
      const err = toApiError(e);
      if (err.code === "REQUEST_ALREADY_SENT") setStatus("pending");
      toast(err.message);
    } finally {
      setAdding(false);
    }
  };

  const title = status === "accepted" ? (initialStatus === "accepted" ? "이미 친구예요" : "새 친구가 됐어요") : "새 친구를 만났어요";

  return (
    <main className="relative flex min-h-dvh flex-col px-5 pb-6">
      {meeting && <MeetFx me={{ id: me.id, name: me.nickname }} friend={{ id: card.id, name: card.nickname }} text="명함을 받아 오는 중" onDone={() => setMeeting(false)} />}
      {letter && !meeting && (
        <Letter from={{ id: card.id, name: card.nickname }} to={me.nickname} title="Nice to meet you" text={`${card.nickname}님의 명함이 도착했어요`} note={card.bio} action="명함 보기" onDone={closeLetter}>
          <PochaFront card={card} edge={card.card_theme} className="w-[46%] rotate-[-3deg] drop-shadow-[0_5px_8px_rgb(40_16_28/0.3)]" />
        </Letter>
      )}
      <header className="pt-[calc(env(safe-area-inset-top)+56px)] pb-6 text-center">
        <h1 className="text-[27px] font-bold">{title}</h1>
        <p className="mt-1.5 text-[14px] text-sub">{sourceText}, 방금 전</p>
      </header>

      <PochaCard card={card} className="mx-auto mb-5 max-w-[200px]" onOpen={pro ? () => setFolio(true) : undefined} />
      {folio && <Portfolio card={card} works={works} isMe={false} onClose={closeFolio} />}
      {(pro || works.length > 0) && (
        <Button className="mb-4" variant="glass" onClick={() => setFolio(true)}>
          포트폴리오 보기
        </Button>
      )}
      <CardView card={card} />

      <div className="pb-safe mt-auto space-y-3 pt-6">
        {status === "accepted" ? (
          <>
            <Button href={`/booth?with=${card.friend_code}`}>
              <IconCamera size={20} /> 같이 찍을래요?
            </Button>
            <div className="flex gap-3">
              <Button variant="glass" className="flex-1" href={`/binder?got=${card.id}`}>
                바인더에 넣기
              </Button>
              <Button variant="mint" className="flex-1" href={`/fam/new?with=${card.id}`}>
                팸에 초대하기
              </Button>
            </div>
          </>
        ) : status === "pending" ? (
          <>
            <Button disabled>친구 요청을 보냈어요</Button>
            <p className="text-center text-[13px] text-sub">상대가 수락하면 친구가 돼요</p>
          </>
        ) : (
          <>
            <Button onClick={() => add()} loading={adding}>
              친구로 추가
            </Button>
            <Button variant="mint" onClick={() => add(true)} disabled={adding}>
              팸에 초대하기
            </Button>
          </>
        )}
        <div className="flex justify-center gap-6 text-[15px] text-sub">
          <Link href="/home" className="py-2">
            나중에
          </Link>
          <button className="py-2" onClick={() => setSafety({ userId: card.id, nickname: card.nickname, kind: "user" })}>
            신고 또는 차단
          </button>
        </div>
        <SafetyMenu target={safety} onClose={() => setSafety(null)} onBlocked={() => router.replace("/home")} />
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Received />
    </Suspense>
  );
}
