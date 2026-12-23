// 다이어리 BGM: 노래 이름만 적거나, 링크를 걸어서 그 자리에서 틀기

export type Track = { title: string; artist: string; url: string };
export const BGM_MAX = 10;

/** embed = 화면 안에서 틀 수 있는 주소. 없으면 링크로 열기만 */
export type Source = { name: string; embed: string | null; height: number; video?: string };

const NAMES: [RegExp, string][] = [[/(^|\.)melon\.com$/, "멜론"], [/(^|\.)genie\.co\.kr$/, "지니"], [/(^|\.)bugs\.co\.kr$/, "벅스"], [/(^|\.)vibe\.naver\.com$/, "바이브"], [/(^|\.)music-flo\.com$/, "플로"]];

/** 공유하기로 복사한 글에서 주소만 꺼냄 ("이 노래 들어 봐 https://...") */
export function findUrl(text: string): string {
  const m = /https?:\/\/[^\s<>"']+/i.exec(text);
  return m ? m[0].slice(0, 400) : "";
}

/** 정해 둔 음악 서비스만 화면 안에서 틂. 나머지는 https 링크로만 */
export function sourceOf(url: string): Source | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^www\.|^m\./, "").toLowerCase();
  const path = u.pathname;
  if (["youtube.com", "music.youtube.com", "youtu.be"].includes(host)) {
    const id = (host === "youtu.be" ? path.slice(1) : (u.searchParams.get("v") ?? /^\/(?:shorts|live|embed)\/([\w-]+)/.exec(path)?.[1] ?? "")).split("/")[0];
    const list = u.searchParams.get("list") ?? "";
    const okList = /^[\w-]{10,80}$/.test(list) && list;
    const base = "https://www.youtube-nocookie.com/embed/";
    if (/^[\w-]{11}$/.test(id)) return { name: "유튜브", embed: `${base}${id}?autoplay=1&playsinline=1${okList ? `&list=${list}` : ""}`, height: 200, video: okList ? undefined : id };
    if (okList) return { name: "유튜브 플리", embed: `${base}videoseries?autoplay=1&playsinline=1&list=${list}`, height: 200 };
  }
  if (host === "open.spotify.com") {
    const m = /^\/(?:intl-[a-z-]+\/)?(track|album|playlist|artist|episode)\/([A-Za-z0-9]{10,40})/.exec(path);
    if (m) return { name: "스포티파이", embed: `https://open.spotify.com/embed/${m[1]}/${m[2]}?autoplay=1`, height: m[1] === "track" || m[1] === "episode" ? 152 : 352 };
  }
  if (host === "music.apple.com" && /^\/[a-z]{2}\/(album|playlist|song)\/[^\s]+$/.test(path)) {
    const song = u.searchParams.get("i");
    const one = song && /^\d+$/.test(song);
    return { name: "애플 뮤직", embed: `https://embed.music.apple.com${path}${one ? `?i=${song}` : ""}`, height: one || path.includes("/song/") ? 175 : 450 };
  }
  if (host === "soundcloud.com" && path.length > 1) return { name: "사운드클라우드", embed: `https://w.soundcloud.com/player/?url=${encodeURIComponent(`https://soundcloud.com${path}`)}&auto_play=true`, height: 166 };
  return { name: NAMES.find(([r]) => r.test(host))?.[1] ?? host, embed: null, height: 0 };
}

/** at 번째부터 틀 주소. 유튜브 노래가 이어져 있으면 다음 곡까지 이어서 */
export function playUrl(list: Track[], at: number): string | null {
  const s = sourceOf(list[at]?.url ?? "");
  if (!s?.embed || !s.video) return s?.embed ?? null;
  const next = [];
  for (const t of [...list.slice(at + 1), ...list.slice(0, at)]) {
    const v = sourceOf(t.url)?.video;
    if (v) next.push(v);
  }
  return next.length ? `${s.embed}&playlist=${next.join(",")}` : s.embed;
}

export const trackName = (t: Track) => [t.title || sourceOf(t.url)?.name || "BGM", t.artist].filter(Boolean).join(" - ");
const text = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
/** 저장된 것 읽기. 이상한 주소는 버림 */
export const readBgm = (raw: unknown): Track[] =>
  (Array.isArray(raw) ? raw : [])
    .slice(0, BGM_MAX)
    .map((t) => ({ title: text(t?.title, 60), artist: text(t?.artist, 40), url: sourceOf(text(t?.url, 400)) ? t.url : "" }))
    .filter((t) => t.title || t.url);
