import { getSupabase } from "@/lib/supabase/client";
import { toApiError } from "@/lib/errors";
import type { Person, Post, PostComment, PostPhoto, Purpose, SocialApi } from "@/lib/types";

const URL_SECONDS = 60 * 60;

async function rpc<T = void>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabase().rpc(fn, args);
  if (error) throw toApiError(error);
  return data as T;
}

/** (주인, 사진) 묶음 -> 잠깐만 열리는 주소. 못 여는 사진은 null */
async function photoUrls(items: ({ owner: string; id: string } | null)[]): Promise<(string | null)[]> {
  const want = items.filter((x) => x !== null);
  if (!want.length) return items.map(() => null);
  const { data } = await getSupabase()
    .storage.from("photos")
    .createSignedUrls(want.map((x) => `${x.owner}/${x.id}.jpg`), URL_SECONDS);
  const urls = new Map(want.map((x, i) => [x.id, data?.[i]?.signedUrl || null]));
  return items.map((x) => (x ? (urls.get(x.id) ?? null) : null));
}

async function listPosts(args: Record<string, unknown>): Promise<Post[]> {
  const rows = await rpc<(Omit<Post, "photos"> & { photos: Omit<PostPhoto, "url">[] })[]>("list_posts", args);
  const all = rows.flatMap((r) => r.photos.map((p) => ({ owner: r.owner_id, id: p.id })));
  const urls = new Map((await photoUrls(all)).map((u, i) => [all[i].id, u ?? ""]));
  return rows.map((r) => ({ ...r, photos: r.photos.map((p) => ({ ...p, url: urls.get(p.id) ?? "" })) }));
}

type CardReader = Pick<import("./types").PairyApi, "getCard" | "getMe">;

export const socialApi = (base: () => CardReader): SocialApi => ({
  async getProfile(friendCode) {
    const [card, me] = await Promise.all([base().getCard(friendCode), base().getMe()]);
    if (!card) return null;
    const [stats, posts, [avatar]] = await Promise.all([
      rpc<{ posts: number; friends: number; meets: number }[]>("profile_stats", { p_user_id: card.id }),
      listPosts({ p_owner: card.id, p_limit: 100 }),
      photoUrls([card.avatar_photo_id ? { owner: card.id, id: card.avatar_photo_id } : null]),
    ]);
    return { card, purpose: (card.purpose ?? "friends") as Purpose, avatar_url: avatar, stats: stats[0] ?? { posts: 0, friends: 0, meets: 0 }, is_me: me.id === card.id, posts };
  },
  listFeed: (before, tag) => listPosts({ p_before: before ?? null, p_limit: 20, p_tag: tag ?? null }),
  async createPost({ photoIds, kind, audience, title, caption, link }) {
    await rpc("create_post", { p_photo_ids: photoIds, p_kind: kind, p_audience: audience, p_title: title ?? null, p_caption: caption ?? null, p_link: link ?? null });
  },
  updatePost: (postId, caption) => rpc("update_post_caption", { p_post_id: postId, p_caption: caption }),
  deletePost: (postId) => rpc("delete_post", { p_post_id: postId }),
  likePost: (postId, on) => rpc<number>("like_post", { p_post_id: postId, p_on: on }),
  listPostComments: (postId) => rpc<PostComment[]>("list_post_comments", { p_post_id: postId }),
  async addPostComment(postId, body) {
    await rpc("add_post_comment", { p_post_id: postId, p_body: body });
  },
  deletePostComment: (commentId) => rpc("delete_post_comment", { p_comment_id: commentId }),
  setAvatar: (photoId) => rpc("set_avatar", { p_photo_id: photoId }),
  setPurpose: (purpose) => rpc("set_purpose", { p_purpose: purpose }),
  async listPeople() {
    const me = (await getSupabase().auth.getUser()).data.user?.id ?? "";
    const rows = await rpc<{ user_id: string; avatar_photo_id: string | null; note_photo_id: string | null; alias: string | null; memo: string | null }[]>("my_people");
    const urls = await photoUrls([
      ...rows.map((r) => (r.avatar_photo_id ? { owner: r.user_id, id: r.avatar_photo_id } : null)),
      ...rows.map((r) => (r.note_photo_id ? { owner: me, id: r.note_photo_id } : null)),
    ]);
    return rows.map((r, i): Person => ({ user_id: r.user_id, alias: r.alias, memo: r.memo, note_photo_id: r.note_photo_id, avatar_url: urls[i], note_photo_url: urls[rows.length + i] }));
  },
  saveFriendNote: (friendId, { alias, memo, photoId }) => rpc("save_friend_note", { p_friend_id: friendId, p_alias: alias, p_memo: memo, p_photo_id: photoId }),
});
