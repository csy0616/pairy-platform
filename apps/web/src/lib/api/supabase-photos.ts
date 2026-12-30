import { getSupabase } from "@/lib/supabase/client";
import { ApiError, toApiError } from "@/lib/errors";
import type { Photo, PhotosApi, RecentMeet } from "@/lib/types";

const BUCKET = "photos";
const URL_SECONDS = 60 * 60;
const COLS = "id, owner_id, kind, width, height, has_original, created_at";
type Row = Omit<Photo, "url" | "people" | "is_mine" | "hidden">;

const path = (p: { owner_id: string; id: string }, original = false) => `${p.owner_id}/${p.id}${original ? "-original" : ""}.jpg`;

function ok<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw toApiError(res.error);
  return res.data as T;
}

async function uid() {
  const { data } = await getSupabase().auth.getUser();
  if (!data.user) throw new ApiError("NOT_AUTHENTICATED");
  return data.user.id;
}

/** DB 줄 -> 화면에서 쓰는 사진 (주소 · 사람 이름 붙이기) */
export async function hydratePhotos(rows: Row[]): Promise<Photo[]> {
  if (!rows.length) return [];
  const sb = getSupabase();
  const me = await uid();
  const [people, urls] = await Promise.all([
    sb.from("photo_people").select("photo_id, user_id, hidden").in("photo_id", rows.map((r) => r.id)).then(ok),
    sb.storage.from(BUCKET).createSignedUrls(rows.map((r) => path(r)), URL_SECONDS).then(ok),
  ]);
  const tags = people as { photo_id: string; user_id: string; hidden: boolean }[];
  const ids = [...new Set([...rows.map((r) => r.owner_id), ...tags.map((t) => t.user_id)])];
  const names = new Map(
    (ok(await sb.from("profiles").select("id, nickname").in("id", ids)) as { id: string; nickname: string }[]).map((p) => [p.id, p.nickname]),
  );
  const name = (id: string) => ({ user_id: id, nickname: names.get(id) ?? "알 수 없음" });
  return rows.map((r, i) => {
    const mine = tags.filter((t) => t.photo_id === r.id);
    return {
      ...r,
      url: urls[i]?.signedUrl ?? "",
      people: [name(r.owner_id), ...mine.map((t) => name(t.user_id))],
      is_mine: r.owner_id === me,
      hidden: mine.some((t) => t.user_id === me && t.hidden),
    };
  });
}

export const photosApi: PhotosApi = {
  async savePhoto({ blob, original, kind, width, height, peopleIds = [] }) {
    const sb = getSupabase();
    const me = await uid();
    const id = crypto.randomUUID();
    const files: [string, Blob][] = [[path({ owner_id: me, id }), blob]];
    if (original) files.push([path({ owner_id: me, id }, true), original]);
    try {
      for (const [p, b] of files) ok(await sb.storage.from(BUCKET).upload(p, b, { contentType: "image/jpeg" }));
      const row = ok(
        await sb.rpc("create_photo", {
          p_id: id,
          p_kind: kind,
          p_width: width,
          p_height: height,
          p_has_original: !!original,
          p_people: peopleIds,
        }),
      ) as Row;
      return (await hydratePhotos([row]))[0];
    } catch (e) {
      await sb.storage.from(BUCKET).remove(files.map(([p]) => p)).catch(() => {}); // 기록 없는 파일이 남지 않게
      throw toApiError(e);
    }
  },

  async replacePhoto(photoId, { blob, original }) {
    const sb = getSupabase();
    const me = await uid();
    const row = ok(await sb.from("photos").select("id, has_original").eq("id", photoId).eq("owner_id", me).maybeSingle()) as { has_original: boolean } | null;
    if (!row) throw new ApiError("PHOTO_NOT_FOUND");
    const files: [string, Blob][] = [[path({ owner_id: me, id: photoId }), blob]];
    if (original && row.has_original) files.push([path({ owner_id: me, id: photoId }, true), original]);
    for (const [p, b] of files) ok(await sb.storage.from(BUCKET).upload(p, b, { contentType: "image/jpeg", upsert: true }));
  },

  async listPhotos(kinds) {
    const sb = getSupabase();
    const me = await uid();
    // 남의 명함 · 스티커북 사진도 읽을 수 있으므로 "내가 찍었거나 같이 찍힌 것"만 골라야 함
    const tagged = (ok(await sb.from("photo_people").select("photo_id").eq("user_id", me).eq("hidden", false)) as { photo_id: string }[]).map((t) => t.photo_id);
    let q = sb.from("photos").select(COLS).order("created_at", { ascending: false }).limit(200);
    q = tagged.length ? q.or(`owner_id.eq.${me},id.in.(${tagged.join(",")})`) : q.eq("owner_id", me);
    q = kinds ? q.in("kind", kinds) : q.neq("kind", "upload");
    return hydratePhotos(ok(await q) as Row[]);
  },

  async getPhoto(photoId) {
    const row = ok(await getSupabase().from("photos").select(COLS).eq("id", photoId).maybeSingle()) as Row | null;
    return row ? (await hydratePhotos([row]))[0] : null;
  },

  async getOriginalUrl(photoId) {
    const me = await uid();
    const { data } = await getSupabase().storage.from(BUCKET).createSignedUrl(path({ owner_id: me, id: photoId }, true), URL_SECONDS);
    return data?.signedUrl ?? null;
  },

  async hidePhoto(photoId, hidden) {
    ok(await getSupabase().rpc("hide_photo", { p_photo_id: photoId, p_hidden: hidden }));
  },

  async deletePhoto(photoId) {
    const sb = getSupabase();
    const me = await uid();
    ok(await sb.rpc("delete_photo", { p_photo_id: photoId }));
    await sb.storage.from(BUCKET).remove([path({ owner_id: me, id: photoId }), path({ owner_id: me, id: photoId }, true)]);
  },

  async listBinderPhotos() {
    const sb = getSupabase();
    const ids = (ok(await sb.from("binder_photos").select("photo_id").order("added_at")) as { photo_id: string }[]).map((r) => r.photo_id);
    if (!ids.length) return [];
    const rows = ok(await sb.from("photos").select(COLS).in("id", ids)) as Row[];
    return hydratePhotos(ids.flatMap((id) => rows.find((r) => r.id === id) ?? []));
  },

  async putInBinder(photoId, on) {
    ok(await getSupabase().rpc("put_in_binder", { p_photo_id: photoId, p_on: on }));
  },

  async recentMeets() {
    return ok(await getSupabase().rpc("recent_meets")) as RecentMeet[];
  },
};
