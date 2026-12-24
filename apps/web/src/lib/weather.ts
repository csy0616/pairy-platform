// 페어리가 알려 주는 날씨: 도시, 예보 읽기, 할 말
//   예보: 노르웨이 기상청 MET Norway (CC BY 4.0, 출처 표시). 내 위치는 쓰지 않고 고른 도시만 봄

import { timeLabel } from "./fairy";

export const CITIES = {
  seoul: ["서울", 37.57, 126.98], incheon: ["인천", 37.46, 126.71], suwon: ["수원", 37.26, 127.03], uijeongbu: ["의정부", 37.74, 127.03], chuncheon: ["춘천", 37.88, 127.73], gangneung: ["강릉", 37.75, 128.88],
  daejeon: ["대전", 36.35, 127.38], sejong: ["세종", 36.48, 127.29], cheongju: ["청주", 36.64, 127.49], cheonan: ["천안", 36.82, 127.11], jeonju: ["전주", 35.82, 127.15], gwangju: ["광주", 35.16, 126.85], mokpo: ["목포", 34.81, 126.39], yeosu: ["여수", 34.76, 127.66],
  daegu: ["대구", 35.87, 128.6], pohang: ["포항", 36.02, 129.34], ulsan: ["울산", 35.54, 129.31], busan: ["부산", 35.18, 129.08], changwon: ["창원", 35.23, 128.68], jeju: ["제주", 33.5, 126.53],
} as const satisfies Record<string, readonly [string, number, number]>;
export type CityId = keyof typeof CITIES;
export const isCity = (v: unknown): v is CityId => typeof v === "string" && Object.hasOwn(CITIES, v);

export type Sky = "sun" | "cloud" | "fog" | "rain" | "snow" | "storm";
/** wet = 비나 눈이 시작하는 시(時). 지금 오고 있으면 null 이고 sky 가 rain · snow */
export type Weather = { temp: number; sky: Sky; wind: number; high: number; low: number; wet: { hour: number; kind: "rain" | "snow" } | null; tomorrow: { high: number; low: number; wet: "rain" | "snow" | null } | null };

type Step = { time: string; data: { instant: { details: { air_temperature?: number; wind_speed?: number } }; next_1_hours?: Part; next_6_hours?: Part } };
type Part = { summary: { symbol_code: string }; details?: { precipitation_amount?: number } };

export const skyOf = (code: string): Sky =>
  /thunder/.test(code) ? "storm" : /snow|sleet/.test(code) ? "snow" : /rain/.test(code) ? "rain" : /fog/.test(code) ? "fog" : /clearsky|fair/.test(code) ? "sun" : "cloud";
const kst = (iso: string) => new Date(Date.parse(iso) + 9 * 3600000);

/** 예보(locationforecast 2.0)에서 오늘 남은 시간과 내일만 추림. 모양이 다르면 null */
export function readForecast(json: unknown, now = Date.now()): Weather | null {
  const all = (json as { properties?: { timeseries?: Step[] } })?.properties?.timeseries;
  if (!Array.isArray(all)) return null;
  const list = all.filter((s) => Date.parse(s.time) > now - 3600000 && typeof s.data?.instant?.details?.air_temperature === "number");
  const first = list[0];
  if (!first || Date.parse(first.time) > now + 6 * 3600000) return null; // 너무 옛날 예보
  const day = (t: number) => new Date(t + 9 * 3600000).toISOString().slice(0, 10);
  const on = (d: string) => list.filter((s) => kst(s.time).toISOString().slice(0, 10) === d);
  const temps = (l: Step[]) => l.map((s) => Math.round(s.data.instant.details.air_temperature!));
  const part = (s: Step) => s.data.next_1_hours ?? s.data.next_6_hours;
  const wetOf = (s: Step) => {
    const p = part(s);
    if (!p || (p.details?.precipitation_amount ?? 0) < 0.2) return null;
    return skyOf(p.summary.symbol_code) === "snow" ? ("snow" as const) : ("rain" as const);
  };
  const today = on(day(now));
  const next = on(day(now + 86400000));
  const sky = skyOf(part(first)?.summary.symbol_code ?? "cloudy");
  const later = today.slice(1).find(wetOf);
  const t = temps([first, ...today]);
  const n = temps(next);
  return {
    temp: temps([first])[0],
    sky,
    wind: Math.round(first.data.instant.details.wind_speed ?? 0),
    high: Math.max(...t),
    low: Math.min(...t),
    wet: later && !["rain", "snow", "storm"].includes(sky) ? { hour: kst(later.time).getUTCHours(), kind: wetOf(later)! } : null,
    tomorrow: n.length ? { high: Math.max(...n), low: Math.min(...n), wet: next.map(wetOf).find(Boolean) ?? null } : null,
  };
}

/** 할 말. 앞에 있을수록 중요함 */
export function weatherLines(w: Weather, city: string, hour: number): string[] {
  const out: string[] = [];
  const at = w.wet && timeLabel(`${w.wet.hour}:00`);
  if (w.sky === "storm") out.push(`${city}에 천둥 쳐요! 오늘은 실내가 최고예요`);
  else if (w.sky === "rain") out.push(`${city}, 지금 비 와요! 우산 챙겼어요?`);
  else if (w.sky === "snow") out.push(`${city}에 눈 와요! 얼른 창밖 봐요!`);
  if (w.wet) out.push(w.wet.kind === "snow" ? `${city}, ${at}쯤 눈 온대요. 설레죠?` : `${city}, ${at}쯤 비 온대요. 우산 꼭!`);
  if (hour >= 20 && w.tomorrow) {
    const m = w.tomorrow;
    out.push(m.wet === "rain" ? `내일 ${city}에 비 온대요. 우산 미리 꺼내 둬요` : m.wet === "snow" ? `내일 ${city}에 눈 온대요! 따뜻하게 입어요` : `내일 ${city}, ${m.low}도에서 ${m.high}도래요`);
  }
  if (w.temp <= -5) out.push(`${city} 지금 ${w.temp}도! 패딩에 장갑까지 풀 장착!`);
  else if (w.temp <= 5) out.push(`${city} 지금 ${w.temp}도! 목도리 하고 나가요`);
  else if (w.temp >= 32) out.push(`${city} 지금 ${w.temp}도! 물 많이 마셔요`);
  else if (w.wind >= 9) out.push(`${city}에 바람 쌩쌩! 저 날아갈 뻔했어요`);
  if (w.high - w.low >= 10) out.push(`${city}, ${w.low}도에서 ${w.high}도까지! 겉옷 챙겨요`);
  if (!out.length) out.push(w.sky === "sun" ? (hour >= 18 || hour < 5 ? `${city} 하늘 맑음! 별 보기 좋은 밤이에요` : `${city} 맑음, ${w.temp}도! 산책하기 딱 좋아요`) : w.sky === "fog" ? `${city}에 안개 꼈어요. 천천히 다녀요` : `${city} 지금 ${w.temp}도, 구름이 폭신해 보여요`);
  return out;
}
