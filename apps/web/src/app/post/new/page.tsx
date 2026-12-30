"use client";

// 올리기: 사진 여러 장이나 글, 또는 둘 다. /post/new · ?kind=work (작품) · ?photo=<앨범 사진 id>

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CAPTION_MAX, POST_PHOTOS_MAX } from "@pairy/shared";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { uploadPhoto } from "@/lib/upload";
import type { PostAudience, PostKind } from "@/lib/types";
import { Button, Loading, TopBar, cx, useToast } from "@/components/ui";
import { IconBack, IconClose, IconPlus } from "@/components/icons";
import { PhotoSource } from "@/components/booth/PhotoSource";

const Choice = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string; off?: boolean }[]; onChange: (v: T) => void }) => (
  <fieldset className="mt-5">
    <legend className="mb-2 text-[14px] font-bold">{label}</legend>
    <div className="flex gap-2">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} disabled={o.off} onClick={() => onChange(o.id)} className={cx("h-11 flex-1 text-[14px] font-semibold", value === o.id ? "grad-primary key-down" : "key")}>
          {o.label}
        </button>
      ))}
    </div>
  </fieldset>
);

/** 고른 사진. albumId 가 있으면 앨범에 이미 있는 것 */
type Shot = { key: string; url: string; canvas?: HTMLCanvasElement; albumId?: string; shared?: boolean };

function Form() {
  const router = useRouter();
  const toast = useToast();
  const sp = useSearchParams();
  const albumId = sp.get("photo");
  const [shots, setShots] = useState<Shot[]>([]);
  const [picking, setPicking] = useState(false);
  const [kind, setKind] = useState<PostKind>(sp.get("kind") === "work" ? "work" : "feed");
  const [audience, setAudience] = useState<PostAudience>(sp.get("kind") === "work" ? "everyone" : "friends");
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!albumId) return;
    api
      .getPhoto(albumId)
      .then((p) => p && setShots((l) => (l.some((s) => s.key === p.id) ? l : [{ key: p.id, url: p.url, albumId: p.id, shared: p.people.length > 1 || p.kind === "diary" }, ...l])))
      .catch(() => {});
  }, [albumId]);

  const shared = shots.some((s) => s.shared); // 친구가 나왔을 수 있는 앨범 사진
  const ready = kind === "work" ? shots.length > 0 && !!title.trim() : shots.length > 0 || !!caption.trim();
  const to: PostAudience = shared ? "friends" : audience;

  const post = async () => {
    setBusy(true);
    try {
      const url = link.trim() && !/^https?:\/\//i.test(link.trim()) ? `https://${link.trim()}` : link.trim();
      // 올리다 끊겨서 다시 눌러도 이미 올라간 사진은 또 올리지 않음
      const photoIds: string[] = [];
      for (const s of shots) {
        s.albumId ??= (await uploadPhoto(s.canvas!)).id;
        photoIds.push(s.albumId);
      }
      await api.createPost({ photoIds, kind, audience: to, title: kind === "work" ? title : "", caption, link: kind === "work" ? url : "" });
      toast("올렸어요");
      if (kind === "feed") router.replace("/feed");
      else router.replace(`/u/${(await api.getMe()).friend_code}?tab=work`);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };

  const field = "field w-full px-1 text-[16px] outline-none ";
  return (
    <main className="px-5 pb-8">
      <TopBar back title={kind === "work" ? "작품 올리기" : "글 올리기"} className="-mx-5" />
      {kind === "work" && <input aria-label="작품 제목" value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} placeholder="작품 제목" className={`${field} mt-1 h-12`} />}
      <textarea
        aria-label="글"
        value={caption}
        maxLength={CAPTION_MAX}
        rows={kind === "work" ? 4 : 5}
        onChange={(e) => setCaption(e.target.value)}
        placeholder={kind === "work" ? "어떤 작업인지 짧게 소개해 주세요. 끝에 #React 처럼 쓴 기술을 적으면 따로 보여 줘요" : "무슨 일이 있었나요? 글만 올려도 돼요. #태그도 달 수 있어요"}
        className={`${field} mt-1 min-h-32 resize-none py-3.5 leading-[1.6] [field-sizing:content]`}
      />
      {caption.length > CAPTION_MAX - 100 && <p className="mt-1 text-right text-[12px] text-sub tabular-nums">{caption.length}/{CAPTION_MAX}</p>}
      <ul className="-mx-5 mt-4 flex gap-2.5 overflow-x-auto px-5 pt-2 pb-1 [scrollbar-width:none]">
        {shots.map((s, i) => (
          <li key={s.key} className="relative shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.url} alt={`올릴 사진 ${i + 1}`} className="h-[132px] w-[106px] rounded-[3px] bg-ink/5 object-cover" />
            <button aria-label={`${i + 1}번 사진 빼기`} onClick={() => setShots(shots.filter((x) => x !== s))} className="absolute -top-2 -right-2 flex size-8 items-center justify-center rounded-full bg-[#1f1a22] text-[#fff]">
              <IconClose size={13} />
            </button>
            {i > 0 && (
              <button aria-label={`${i + 1}번 사진을 앞으로`} onClick={() => setShots(shots.map((x, k) => (k === i - 1 ? s : k === i ? shots[i - 1] : x)))} className="absolute bottom-1 left-1 flex size-8 items-center justify-center rounded-full bg-[#1f1a22]/70 text-[#fff]">
                <IconBack size={13} />
              </button>
            )}
          </li>
        ))}
        {shots.length < POST_PHOTOS_MAX && (
          <li className="shrink-0">
            <button onClick={() => setPicking(true)} className="flex h-[132px] w-[106px] flex-col items-center justify-center gap-2 rounded-[3px] border-2 border-dashed border-ink/25 text-[13px] font-semibold text-sub">
              <IconPlus size={24} />
              {shots.length ? `${shots.length}/${POST_PHOTOS_MAX}` : "사진 넣기"}
            </button>
          </li>
        )}
      </ul>

      <Choice
        label="어디에"
        value={kind}
        onChange={(k) => {
          setKind(k);
          setAudience(k === "work" ? "everyone" : "friends");
        }}
        options={[
          { id: "feed", label: "피드" },
          { id: "work", label: "포트폴리오" },
        ]}
      />
      {kind === "work" && <input aria-label="링크" inputMode="url" autoCapitalize="none" value={link} maxLength={190} onChange={(e) => setLink(e.target.value)} placeholder="링크 (선택)" className={`${field} mt-3 h-12`} />}
      <Choice
        label="누가 볼 수 있나요"
        value={to}
        onChange={setAudience}
        options={[
          { id: "friends", label: "친구만" },
          { id: "everyone", label: "모두", off: shared },
        ]}
      />
      <p className="mt-2 text-[13px] leading-relaxed text-sub">
        {shared ? "친구가 나온 사진과 다이어리가 있으면 친구 공개로만 올릴 수 있어요." : to === "everyone" ? "내 명함이나 프로필을 연 Pairy 사용자는 누구나 볼 수 있어요." : "나와 친구인 사람만 볼 수 있어요."}
      </p>
      <Button className="mt-6" onClick={post} loading={busy} disabled={!ready}>
        올리기
      </Button>
      <PhotoSource
        open={picking}
        onClose={() => setPicking(false)}
        many={POST_PHOTOS_MAX - shots.length}
        onPick={(canvas) => setShots((l) => (l.length < POST_PHOTOS_MAX ? [...l, { key: crypto.randomUUID(), canvas, url: canvas.toDataURL("image/jpeg", 0.8) }] : l))}
      />
    </main>
  );
}

export default function NewPostPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Form />
    </Suspense>
  );
}
