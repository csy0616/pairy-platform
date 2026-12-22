import { ApiError } from "@/lib/errors";
import { idbDel, idbGet, idbKeys, idbSet } from "@/lib/idb";
import type { Photo, PhotosApi } from "@/lib/types";
import { demoWorld } from "./demo-world";

// 데모 앨범: 이 브라우저의 IndexedDB 에만 저장

const PREFIX = "demo-photo:";
type Stored = Omit<Photo, "url"> & { blob: Blob; original?: Blob | null };

const urls = new Map<string, string>(); // 같은 사진은 같은 blob: 주소를 다시 씀
const url = (key: string, blob: Blob) => {
  if (!urls.has(key)) urls.set(key, URL.createObjectURL(blob));
  return urls.get(key)!;
};
const view = ({ blob, original, ...p }: Stored): Photo => ({ ...p, has_original: !!original, url: url(p.id, blob) });

async function find(id: string) {
  return (await idbGet<Stored>(PREFIX + id)) ?? null;
}

export const demoPhotos: PhotosApi = {
  async savePhoto({ blob, original, kind, width, height, peopleIds = [] }) {
    const { me, friends } = demoWorld();
    const people = peopleIds.map((id) => {
      const f = friends.find((x) => x.user_id === id);
      if (!f) throw new ApiError("FRIEND_NOT_FOUND");
      return { user_id: f.user_id, nickname: f.nickname };
    });
    const p: Stored = {
      id: crypto.randomUUID(),
      owner_id: me.user_id,
      kind,
      width,
      height,
      has_original: !!original,
      created_at: new Date().toISOString(),
      people: [me, ...people],
      is_mine: true,
      hidden: false,
      blob,
      original,
    };
    await idbSet(PREFIX + p.id, p);
    return view(p);
  },

  async listPhotos(kinds) {
    const all = (await Promise.all((await idbKeys(PREFIX)).map((k) => idbGet<Stored>(k)))).filter((p): p is Stored => !!p);
    return all
      .filter((p) => !p.hidden && (kinds ? kinds.includes(p.kind) : p.kind !== "upload"))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(view);
  },

  async getPhoto(id) {
    const p = await find(id);
    return p ? view(p) : null;
  },

  async getOriginalUrl(id) {
    const p = await find(id);
    return p?.original ? url(`${id}-original`, p.original) : null;
  },

  async hidePhoto(id, hidden) {
    const p = await find(id);
    if (!p) throw new ApiError("PHOTO_NOT_FOUND");
    await idbSet(PREFIX + id, { ...p, hidden });
  },

  async deletePhoto(id) {
    await idbDel(PREFIX + id);
  },

  async recentMeets() {
    return demoWorld()
      .friends.filter((f) => f.meet_count > 0)
      .slice(0, 1)
      .map((f) => ({ friend_id: f.user_id, nickname: f.nickname, meet_count: f.meet_count, met_at: new Date(Date.now() - 4 * 60_000).toISOString() }));
  },
};
