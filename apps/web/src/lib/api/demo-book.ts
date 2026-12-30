import { ApiError } from "@/lib/errors";
import { kstDate } from "@/lib/date";
import type { BookApi, BookComment, BookContent, BookPlacement, BookReaction } from "@/lib/types";
import { demoPhotos } from "./demo-photos";
import { demoWorld } from "./demo-world";

// 데모 스티커북: localStorage. 다른 탭에서 꾸미면 storage 이벤트로 실시간처럼 보임

type Item = BookPlacement & BookContent & { id: string; fam_id: string; day: string; author_id: string; reactions: { user_id: string; kind: BookReaction }[]; comments: BookComment[] };
const KEY = "pairy-demo-book-v1";
const id = () => crypto.randomUUID();

function seed(): Item[] {
  const day = kstDate();
  const base = { fam_id: "fam-run", day, reactions: [], comments: [] };
  return [
    { ...base, id: id(), author_id: "u-minjae", kind: "text", text: "다음 주엔 6km 가보자!", color: "#FFF3B0", x: 0.3, y: 0.3, size: 0.4, rotation: -5, reactions: [{ user_id: "u-jiwoo", kind: "heart" }] },
    { ...base, id: id(), author_id: "u-jiwoo", kind: "sticker", sticker: "fairybutterfly", x: 0.76, y: 0.24, size: 0.24, rotation: 10 },
    { ...base, id: id(), author_id: "u-jiwoo", kind: "receipt", receipt: { nickname: "지우", steps: 4210, km: 3.03, points: 4710 }, x: 0.7, y: 0.6, size: 0.36, rotation: 4, comments: [{ id: id(), user_id: "u-seoyeon", nickname: "서연", body: "오늘 제일 많이 걸었네", created_at: new Date().toISOString() }] },
  ];
}

function load(): Item[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Item[];
  } catch {
    /* 새로 만듦 */
  }
  const s = seed();
  save(s);
  return s;
}
const listeners = new Set<() => void>();
function save(items: Item[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}
function edit(itemId: string, fn: (i: Item) => void) {
  const all = load();
  const it = all.find((i) => i.id === itemId);
  if (!it) throw new ApiError("BOOK_ITEM_NOT_FOUND");
  fn(it);
  save(all);
}
const fam = (famId: string) => {
  const f = demoWorld().fams.find((x) => x.id === famId);
  if (!f) throw new ApiError("FAM_NOT_FOUND");
  return f;
};

export const demoBook: BookApi = {
  async listBookDays(famId) {
    const count = new Map<string, number>();
    for (const i of load()) if (i.fam_id === famId) count.set(i.day, (count.get(i.day) ?? 0) + 1);
    return [...count].map(([day, item_count]) => ({ day, item_count })).sort((a, b) => b.day.localeCompare(a.day));
  },

  async getBookPage(famId, day) {
    const f = fam(famId);
    const me = demoWorld().me.user_id;
    const name = (uid: string) => f.members.find((m) => m.user_id === uid)?.nickname ?? "알 수 없음";
    const items = await Promise.all(
      load()
        .filter((i) => i.fam_id === famId && i.day === day)
        .map(async ({ reactions, ...i }) => ({
          ...i,
          author_name: name(i.author_id),
          url: i.kind === "photo" ? ((await demoPhotos.getPhoto(i.photo_id))?.url ?? null) : null,
          hearts: reactions.filter((r) => r.kind === "heart").length,
          sparkles: reactions.filter((r) => r.kind === "sparkle").length,
          my_reactions: reactions.filter((r) => r.user_id === me).map((r) => r.kind),
        })),
    );
    const today = day === kstDate();
    return { items: items.filter((i) => i.kind !== "photo" || i.url), steps: today ? f.today_steps : 0, meets: today && f.members.length > 1 ? [[f.members[0].nickname, f.members[1].nickname]] : [] };
  },

  async addBookItem(famId, day, item) {
    fam(famId);
    if (day > kstDate()) throw new ApiError("BOOK_DAY_INVALID");
    const it = { ...item, id: id(), fam_id: famId, day, author_id: demoWorld().me.user_id, reactions: [], comments: [] } as Item;
    save([...load(), it]);
    return it.id;
  },

  async moveBookItem(itemId, p) {
    edit(itemId, (i) => Object.assign(i, p));
    const all = load();
    save([...all.filter((i) => i.id !== itemId), all.find((i) => i.id === itemId)!]); // 옮긴 것이 맨 위로
  },

  async editBookItem(itemId, content) {
    edit(itemId, (i) => {
      if (i.author_id !== demoWorld().me.user_id || i.kind !== content.kind) throw new ApiError("BOOK_ITEM_NOT_FOUND");
      Object.assign(i, content);
    });
  },

  async removeBookItem(itemId) {
    const all = load();
    const me = demoWorld().me.user_id;
    const it = all.find((i) => i.id === itemId);
    if (!it || (it.author_id !== me && fam(it.fam_id).owner_id !== me)) throw new ApiError("BOOK_ITEM_NOT_FOUND");
    save(all.filter((i) => i.id !== itemId));
  },

  async toggleBookReaction(itemId, kind) {
    const me = demoWorld().me.user_id;
    edit(itemId, (i) => {
      const had = i.reactions.some((r) => r.user_id === me && r.kind === kind);
      i.reactions = had ? i.reactions.filter((r) => !(r.user_id === me && r.kind === kind)) : [...i.reactions, { user_id: me, kind }];
    });
  },

  async addBookComment(itemId, body) {
    const { me } = demoWorld();
    edit(itemId, (i) => i.comments.push({ id: id(), user_id: me.user_id, nickname: me.nickname, body: body.trim(), created_at: new Date().toISOString() }));
  },

  async removeBookComment(commentId) {
    const me = demoWorld().me.user_id;
    save(load().map((i) => ({ ...i, comments: i.comments.filter((c) => c.id !== commentId || c.user_id !== me) })));
  },

  async removeMyBookPhotos(famId) {
    const me = demoWorld().me.user_id;
    save(load().filter((i) => !(i.fam_id === famId && i.author_id === me && i.kind === "photo")));
  },

  joinBookPage(_famId, _day, _me, onChange, onPeople) {
    listeners.add(onChange);
    const onStorage = (e: StorageEvent) => e.key === KEY && onChange();
    window.addEventListener("storage", onStorage);
    const t = setTimeout(() => onPeople(["지우"]), 1200);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
      clearTimeout(t);
    };
  },
};
