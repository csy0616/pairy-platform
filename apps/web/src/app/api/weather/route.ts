// 도시 날씨. 예보 서버에 앱이 직접 묻지 않고 여기서 한 번 받아 나눠 줌 (사용자 IP 도 넘어가지 않음)
//   api.met.no 이용 조건: 누가 부르는지 밝히기, Expires 전에는 다시 묻지 않기, If-Modified-Since
import { CITIES, isCity, readForecast, type CityId } from "@/lib/weather";

const BASE = process.env.WEATHER_API ?? "https://api.met.no";
const WHO = `Pairy/0.1 ${process.env.WEATHER_CONTACT || "https://github.com/csy0616/pairy-platform"}`;
type Kept = { json: unknown; until: number; modified: string | null };
const kept = new Map<CityId, Kept>();
const asking = new Map<CityId, Promise<Kept | null>>();

async function ask(city: CityId): Promise<Kept | null> {
  const old = kept.get(city);
  const [, lat, lon] = CITIES[city];
  try {
    const res = await fetch(`${BASE}/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`, {
      headers: { "User-Agent": WHO, ...(old?.modified && { "If-Modified-Since": old.modified }) },
      signal: AbortSignal.timeout(4500),
      cache: "no-store",
    });
    const until = Math.max(Date.parse(res.headers.get("expires") ?? "") || 0, Date.now() + 10 * 60_000) + Math.random() * 60_000;
    if (res.status === 304 && old) kept.set(city, { ...old, until });
    else if (res.ok) kept.set(city, { json: await res.json(), until, modified: res.headers.get("last-modified") });
    else if (old) kept.set(city, { ...old, until }); // 막혔으면 잠시 쉬었다가
  } catch {
    if (old) kept.set(city, { ...old, until: Date.now() + 5 * 60_000 });
  }
  return kept.get(city) ?? null;
}

export async function GET(req: Request) {
  const city = new URL(req.url).searchParams.get("city");
  if (!isCity(city)) return Response.json({ error: "CITY" }, { status: 400 });
  let now = kept.get(city) ?? null;
  if (!now || now.until < Date.now()) {
    // 여럿이 동시에 물어도 한 번만
    const job = asking.get(city) ?? ask(city).finally(() => asking.delete(city));
    asking.set(city, job);
    now = await job;
  }
  const w = now && readForecast(now.json);
  if (!w) return Response.json({ error: "WEATHER" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return Response.json(w, { headers: { "Cache-Control": "public, max-age=600, s-maxage=1800" } });
}
