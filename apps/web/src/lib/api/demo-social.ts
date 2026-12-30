import { ApiError } from "@/lib/errors";
import type { Card, Person, Post, PostComment, Purpose, SocialApi } from "@/lib/types";
import { tagsOf } from "@/lib/hashtag";
import { demoPhotos } from "./demo-photos";
import { demoWorld } from "./demo-world";

// 데모 피드. 글 · 좋아요 · 메모는 localStorage, 사진은 demo-photos(IndexedDB)

const KEY = "pairy-demo-social";
type Saved = {
  avatar: string | null;
  purpose: Purpose;
  notes: Record<string, { alias: string | null; memo: string | null; photoId: string | null }>;
  /** 예전에 저장한 글에는 photo_ids 대신 photo_id 하나가 있음 */
  mine: (Omit<Post, "photos" | "liked" | "like_count" | "comment_count"> & { photo_ids?: string[]; photo_id?: string })[];
  likes: string[];
  comments: (PostComment & { post_id: string })[];
};
const load = (): Saved => {
  const empty: Saved = { avatar: null, purpose: "friends", notes: {}, mine: [], likes: [], comments: [] };
  try {
    return { ...empty, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>) };
  } catch {
    return empty;
  }
};
const change = (fn: (s: Saved) => void) => {
  const s = load();
  fn(s);
  localStorage.setItem(KEY, JSON.stringify(s));
};
const now = () => new Date().toISOString();

/** 친구들이 올린 것처럼 보이는 예시 글. 사진은 앱에 들어 있는 배경 · 스티커 */
type Sample = { code: string; img: string | null; more?: string[]; width?: number; height?: number; hours: number; likes: number } & Partial<Pick<Post, "kind" | "audience" | "title" | "caption" | "link">>;
const SAMPLES: Sample[] = [
  { code: "MINJA3", img: "/backgrounds/aurora.webp", more: ["/backgrounds/pearl.webp", "/demo/bus.webp"], hours: 2, likes: 12, caption: "오늘 하늘 #겨울 #하늘" },
  { code: "MINJA3", img: null, hours: 9, likes: 7, caption: "첫눈 오면 다 같이 붕어빵 먹으러 가기로 했다\n올 사람 댓글 #겨울" },
  { code: "MINJA3", img: "/stickers/chromebutterfly.webp", hours: 27, likes: 8, kind: "work", audience: "everyone", title: "크롬 나비 키링", caption: "은으로 직접 깎은 키링이에요", link: "https://example.com/minjae" },
  { code: "MINJA3", img: "/backgrounds/pearl.webp", hours: 50, likes: 5, kind: "work", audience: "everyone", title: "필름 사진집" },
  { code: "MINJA3", img: "/backgrounds/leopard.webp", hours: 74, likes: 21, caption: "새 폰케이스 어때" },
  { code: "TEOOO7", img: "/demo/bus.webp", width: 1280, height: 800, hours: 200, likes: 9, kind: "work", audience: "everyone", title: "버스 언제 와", caption: "자주 타는 정류장만 모아서 도착 시간을 보여 주는 웹이에요. 공공 데이터를 30초마다 새로 받아요. #TypeScript #React #Node.js", link: "https://github.com/example/bus" },
  { code: "TEOOO7", img: "/demo/log.webp", width: 1280, height: 800, hours: 900, likes: 4, kind: "work", audience: "everyone", title: "풀이 기록", caption: "알고리즘 문제를 풀고 나서 걸린 시간과 막힌 곳을 적어 두는 서비스예요. #Next.js #PostgreSQL", link: "https://github.com/example/log" },
  { code: "TEOOO7", img: "/demo/cli.webp", width: 1280, height: 800, hours: 1700, likes: 6, kind: "work", audience: "everyone", title: "시간표 CLI", caption: "터미널에서 오늘 수업을 바로 확인하는 명령어 도구예요. #Go", link: "https://github.com/example/today" },
];

async function samples(): Promise<Post[]> {
  const s = load();
  return demoWorld().friends.flatMap((f) =>
    SAMPLES.flatMap((x, i): Post[] => {
      if (x.code !== f.friend_code) return [];
      const id = `demo-post-${i}`;
      const liked = s.likes.includes(id);
      return [
        {
          id, owner_id: f.user_id, nickname: f.nickname, friend_code: f.friend_code, photos: [x.img, ...(x.more ?? [])].flatMap((url, k) => (url ? [{ id: `${id}-${k}`, url, width: x.width ?? 1000, height: x.height ?? 1000 }] : [])),
          kind: x.kind ?? "feed", audience: x.audience ?? "friends", title: x.title ?? null, caption: x.caption ?? null, link: x.link ?? null,
          created_at: new Date(Date.now() - x.hours * 3_600_000).toISOString(), like_count: x.likes + Number(liked), liked, comment_count: s.comments.filter((c) => c.post_id === id).length,
        },
      ];
    }),
  );
}

async function mine(): Promise<Post[]> {
  const s = load();
  const posts = await Promise.all(
    s.mine.map(async (p): Promise<Post | null> => {
      const { photo_ids, photo_id, ...post } = p;
      const ids = photo_ids ?? (photo_id ? [photo_id] : []);
      const photos = (await Promise.all(ids.map((id) => demoPhotos.getPhoto(id)))).filter((x) => x !== null).map(({ id, url, width, height }) => ({ id, url, width, height }));
      const liked = s.likes.includes(p.id);
      // 붙은 사진을 앨범에서 모두 지웠으면 글도 없어짐
      return ids.length && !photos.length ? null : { ...post, photos, like_count: Number(liked), liked, comment_count: s.comments.filter((c) => c.post_id === p.id).length };
    }),
  );
  return posts.filter((p) => p !== null);
}
const newest = (a: Post, b: Post) => b.created_at.localeCompare(a.created_at);

export const demoSocial = (getCard: (code: string) => Promise<Card | null>): SocialApi => ({
  async getProfile(friendCode) {
    const card = await getCard(friendCode);
    if (!card) return null;
    const { me, friends } = demoWorld();
    const s = load();
    const isMe = card.id === me.user_id;
    const posts = isMe ? await mine() : (await samples()).filter((p) => p.owner_id === card.id);
    return {
      card,
      purpose: isMe ? s.purpose : ["MINJA3", "TEOOO7"].includes(card.friend_code) ? "portfolio" : "friends",
      avatar_url: isMe && s.avatar ? ((await demoPhotos.getPhoto(s.avatar))?.url ?? null) : null,
      stats: { posts: posts.length, friends: isMe ? friends.length : 24, meets: isMe ? friends.reduce((n, f) => n + f.meet_count, 0) : (friends.find((f) => f.user_id === card.id)?.meet_count ?? 0) },
      is_me: isMe,
      posts: posts.sort(newest),
    };
  },
  async listFeed(before, tag) {
    return [...(await mine()), ...(await samples())].filter((p) => p.kind === "feed" && (!before || p.created_at < before) && (!tag || tagsOf(p.caption).includes(tag.toLowerCase()))).sort(newest);
  },
  async createPost({ photoIds, kind, audience, title, caption, link }) {
    const photos = await Promise.all(photoIds.map((id) => demoPhotos.getPhoto(id)));
    if (photos.some((p) => !p)) throw new ApiError("PHOTO_NOT_FOUND");
    if (!photos.length && (kind === "work" || !caption?.trim())) throw new ApiError("POST_EMPTY");
    if (audience === "everyone" && photos.some((p) => p && (p.people.length > 1 || p.kind === "diary"))) throw new ApiError("POST_FRIENDS_ONLY");
    const { me } = demoWorld();
    change((s) =>
      s.mine.unshift({
        id: crypto.randomUUID(), owner_id: me.user_id, nickname: me.nickname, friend_code: "HAEUN1", photo_ids: photoIds,
        kind, audience, title: title?.trim() || null, caption: caption?.trim() || null, link: link?.trim() || null, created_at: now(),
      }),
    );
  },
  async updatePost(id, caption) {
    const p = load().mine.find((x) => x.id === id);
    if (!p) throw new ApiError("POST_NOT_FOUND");
    if (!caption.trim() && !p.photo_ids?.length && !p.photo_id) throw new ApiError("POST_EMPTY");
    change((s) => s.mine.forEach((x) => x.id === id && (x.caption = caption.trim() || null)));
  },
  async deletePost(id) {
    change((s) => (s.mine = s.mine.filter((p) => p.id !== id)));
  },
  async likePost(id, on) {
    change((s) => (s.likes = on ? [...new Set([...s.likes, id])] : s.likes.filter((x) => x !== id)));
    return [...(await mine()), ...(await samples())].find((p) => p.id === id)?.like_count ?? 0;
  },
  listPostComments: async (id) => load().comments.filter((c) => c.post_id === id),
  async addPostComment(id, body) {
    if (!body.trim()) throw new ApiError("COMMENT_REQUIRED");
    const { me } = demoWorld();
    change((s) => s.comments.push({ id: crypto.randomUUID(), post_id: id, user_id: me.user_id, nickname: me.nickname, body: body.trim(), created_at: now() }));
  },
  async deletePostComment(id) {
    change((s) => (s.comments = s.comments.filter((c) => c.id !== id)));
  },
  async setAvatar(photoId) {
    change((s) => (s.avatar = photoId));
  },
  async setPurpose(purpose) {
    change((s) => (s.purpose = purpose));
  },
  async listPeople() {
    const s = load();
    const url = async (id: string | null) => (id ? ((await demoPhotos.getPhoto(id))?.url ?? null) : null);
    const out: Person[] = await Promise.all(
      Object.entries(s.notes).map(async ([user_id, n]) => ({ user_id, avatar_url: null, note_photo_id: n.photoId, note_photo_url: await url(n.photoId), alias: n.alias, memo: n.memo })),
    );
    if (s.avatar) out.push({ user_id: demoWorld().me.user_id, avatar_url: await url(s.avatar), note_photo_id: null, note_photo_url: null, alias: null, memo: null });
    return out;
  },
  async saveFriendNote(friendId, { alias, memo, photoId }) {
    change((s) => {
      if (alias.trim() || memo.trim() || photoId) s.notes[friendId] = { alias: alias.trim() || null, memo: memo.trim() || null, photoId };
      else delete s.notes[friendId];
    });
  },
});
