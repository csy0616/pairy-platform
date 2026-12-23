import { getSupabase } from "@/lib/supabase/client";
import { toApiError } from "@/lib/errors";
import type { BookApi, BookContent, BookItem, BookPage, BookReaction } from "@/lib/types";

function ok<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw toApiError(res.error);
  return res.data as T;
}

type Row = {
  id: string;
  author_id: string;
  kind: BookContent["kind"];
  photo_id: string | null;
  payload: Record<string, unknown>;
  x: number;
  y: number;
  size: number;
  rotation: number;
  photos: { owner_id: string } | null;
  book_reactions: { user_id: string; kind: BookReaction }[];
  book_comments: { id: string; user_id: string; body: string; created_at: string }[];
};

export const bookApi: BookApi = {
  async listBookDays(famId) {
    return ok(await getSupabase().rpc("book_days", { p_fam_id: famId })) as { day: string; item_count: number }[];
  },

  async getBookPage(famId, day) {
    const sb = getSupabase();
    const [{ data: auth }, rowsRes, summaryRes] = await Promise.all([
      sb.auth.getUser(),
      sb
        .from("fam_book_items")
        .select("id, author_id, kind, photo_id, payload, x, y, size, rotation, photos(owner_id), book_reactions(user_id, kind), book_comments(id, user_id, body, created_at)")
        .eq("fam_id", famId)
        .eq("day", day)
        .order("z"),
      sb.rpc("book_summary", { p_fam_id: famId, p_day: day }),
    ]);
    const rows = ok(rowsRes) as unknown as Row[];
    const me = auth.user?.id;
    const ids = [...new Set(rows.flatMap((r) => [r.author_id, ...r.book_comments.map((c) => c.user_id)]))];
    const photos = rows.filter((r) => r.photo_id && r.photos);
    const [people, signed] = await Promise.all([
      ids.length ? sb.from("profiles").select("id, nickname").in("id", ids).then(ok) : [],
      photos.length ? sb.storage.from("photos").createSignedUrls(photos.map((r) => `${r.photos!.owner_id}/${r.photo_id}.jpg`), 3600).then(ok) : [],
    ]);
    const names = new Map((people as { id: string; nickname: string }[]).map((p) => [p.id, p.nickname]));
    const name = (id: string) => names.get(id) ?? "알 수 없음";
    const urls = new Map(photos.map((r, i) => [r.id, signed[i]?.signedUrl ?? null]));
    const items = rows.map(
      (r) =>
        ({
          ...r.payload,
          kind: r.kind,
          photo_id: r.photo_id,
          id: r.id,
          author_id: r.author_id,
          author_name: name(r.author_id),
          x: r.x,
          y: r.y,
          size: r.size,
          rotation: r.rotation,
          url: urls.get(r.id) ?? null,
          hearts: r.book_reactions.filter((x) => x.kind === "heart").length,
          sparkles: r.book_reactions.filter((x) => x.kind === "sparkle").length,
          my_reactions: r.book_reactions.filter((x) => x.user_id === me).map((x) => x.kind),
          comments: r.book_comments
            .map((c) => ({ ...c, nickname: name(c.user_id) }))
            .sort((a, b) => a.created_at.localeCompare(b.created_at)),
        }) as BookItem,
    );
    return { items, ...(ok(summaryRes) as Omit<BookPage, "items">) };
  },

  async addBookItem(famId, day, { x, y, size, rotation, kind, ...content }) {
    const { photo_id, ...payload } = content as { photo_id?: string } & Record<string, unknown>;
    const row = ok(
      await getSupabase().rpc("add_book_item", {
        p_fam_id: famId,
        p_day: day,
        p_kind: kind,
        p_photo_id: photo_id ?? null,
        p_payload: payload,
        p_x: x,
        p_y: y,
        p_size: size,
        p_rotation: rotation,
      }),
    ) as { id: string };
    return row.id;
  },

  async moveBookItem(itemId, p) {
    ok(await getSupabase().rpc("move_book_item", { p_item_id: itemId, p_x: p.x, p_y: p.y, p_size: p.size, p_rotation: p.rotation }));
  },
  async editBookItem(itemId, content) {
    const payload: Record<string, unknown> = { ...content };
    delete payload.kind; // 종류와 사진은 바꿀 수 없음
    delete payload.photo_id;
    ok(await getSupabase().rpc("edit_book_item", { p_item_id: itemId, p_payload: payload }));
  },
  async removeBookItem(itemId) {
    ok(await getSupabase().rpc("remove_book_item", { p_item_id: itemId }));
  },
  async toggleBookReaction(itemId, kind) {
    ok(await getSupabase().rpc("toggle_book_reaction", { p_item_id: itemId, p_kind: kind }));
  },
  async addBookComment(itemId, body) {
    ok(await getSupabase().rpc("add_book_comment", { p_item_id: itemId, p_body: body }));
  },
  async removeBookComment(commentId) {
    ok(await getSupabase().rpc("remove_book_comment", { p_comment_id: commentId }));
  },
  async removeMyBookPhotos(famId) {
    ok(await getSupabase().rpc("remove_my_book_photos", { p_fam_id: famId }));
  },

  joinBookPage(famId, day, me, onChange, onPeople) {
    const sb = getSupabase();
    const channel = sb.channel(`book-${famId}-${day}`, { config: { presence: { key: me.id } } });
    // 반응 · 댓글에는 fam_id 가 없지만 RLS 가 볼 수 있는 것만 보내 줌
    channel.on("postgres_changes", { event: "*", schema: "public", table: "fam_book_items", filter: `fam_id=eq.${famId}` }, onChange);
    for (const table of ["book_reactions", "book_comments"]) channel.on("postgres_changes", { event: "*", schema: "public", table }, onChange);
    // 지운 줄은 fam_id 없이 id 만 와서 위 필터에 안 걸림
    channel.on("postgres_changes", { event: "DELETE", schema: "public", table: "fam_book_items" }, onChange);
    channel.on("presence", { event: "sync" }, () => {
      const people = channel.presenceState<{ nickname: string }>();
      onPeople(Object.entries(people).filter(([id]) => id !== me.id).map(([, v]) => v[0].nickname));
    });
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") channel.track({ nickname: me.nickname });
    });
    return () => {
      sb.removeChannel(channel);
    };
  },
};
