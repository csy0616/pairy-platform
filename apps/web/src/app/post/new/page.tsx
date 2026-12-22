"use client";

// 올리기: /post/new · ?kind=work (작품) · ?photo=<앨범 사진 id>

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { uploadPhoto } from "@/lib/upload";
import type { Photo, PostAudience, PostKind } from "@/lib/types";
import { Button, Loading, TopBar, cx, useToast } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { PhotoSource } from "@/components/booth/PhotoSource";

const Choice = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string; off?: boolean }[]; onChange: (v: T) => void }) => (
  <fieldset className="mt-5">
    <legend className="mb-2 text-[14px] font-bold">{label}</legend>
    <div className="glass flex rounded-full p-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} disabled={o.off} onClick={() => onChange(o.id)} className={cx("h-10 flex-1 rounded-full text-[14px] font-bold disabled:opacity-35", value === o.id ? "bg-ink/10" : "text-sub")}>
          {o.label}
        </button>
      ))}
    </div>
  </fieldset>
);

function Form() {
  const router = useRouter();
  const toast = useToast();
  const sp = useSearchParams();
  const albumId = sp.get("photo");
  const [album, setAlbum] = useState<Photo | null>(null);
  const [picked, setPicked] = useState<{ canvas: HTMLCanvasElement; url: string } | null>(null);
  const [picking, setPicking] = useState(!albumId);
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
      .then(setAlbum)
      .catch(() => {});
  }, [albumId]);

  const src = picked?.url ?? album?.url;
  const shared = !picked && ((album?.people.length ?? 0) > 1 || album?.kind === "diary"); // 친구가 나왔을 수 있는 앨범 사진
  const to: PostAudience = shared ? "friends" : audience;

  const post = async () => {
    setBusy(true);
    try {
      const url = link.trim() && !/^https?:\/\//i.test(link.trim()) ? `https://${link.trim()}` : link.trim();
      const photoId = picked ? (await uploadPhoto(picked.canvas)).id : album!.id;
      await api.createPost({ photoId, kind, audience: to, title: kind === "work" ? title : "", caption, link: kind === "work" ? url : "" });
      toast("올렸어요");
      if (kind === "feed") router.replace("/feed");
      else router.replace(`/u/${(await api.getMe()).friend_code}?tab=work`);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };

  const field = "glass w-full rounded-[16px] px-4 text-[16px] outline-none focus:border-(--t-accent)";
  return (
    <main className="px-5 pb-8">
      <TopBar back title={kind === "work" ? "작품 올리기" : "사진 올리기"} className="-mx-5" />
      <button
        onClick={() => setPicking(true)}
        aria-label={src ? "사진 바꾸기" : "사진 고르기"}
        className={cx("mt-1 flex w-full items-center justify-center overflow-hidden rounded-[22px]", src ? "bg-ink/5" : "aspect-square border-2 border-dashed border-ink/25 text-sub")}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="올릴 사진" className="max-h-[48dvh] w-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-[15px] font-bold">
            <IconPlus size={30} /> 사진 고르기
          </span>
        )}
      </button>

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
      {kind === "work" && <input aria-label="작품 제목" value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} placeholder="작품 제목" className={`${field} mt-4 h-12`} />}
      <textarea aria-label="설명" value={caption} maxLength={300} rows={3} onChange={(e) => setCaption(e.target.value)} placeholder={kind === "work" ? "어떤 작업인지 짧게 소개해 주세요" : "하고 싶은 말"} className={`${field} mt-3 resize-none py-3.5`} />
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
        {shared ? "친구가 나온 사진과 다이어리는 친구 공개로만 올릴 수 있어요." : to === "everyone" ? "내 명함이나 프로필을 연 Pairy 사용자는 누구나 볼 수 있어요." : "나와 친구인 사람만 볼 수 있어요."}
      </p>
      <Button className="mt-6" onClick={post} loading={busy} disabled={!src || (kind === "work" && !title.trim())}>
        올리기
      </Button>
      <PhotoSource
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(canvas) => setPicked({ canvas, url: canvas.toDataURL("image/jpeg", 0.85) })}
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
