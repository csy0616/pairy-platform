import { describe, expect, it } from "vitest";
import { occasionLines } from "./occasions";
import { linesFor } from "./fairy-visit";
import { readForecast, skyOf, weatherLines, type Weather } from "./weather";

const NOW = Date.parse("2026-12-24T08:20:00+09:00");
/** 8시부터 40시간. 오후 3시에 비, 내일은 눈 */
const step = (i: number) => {
  const wet = i === 7 ? ["rain", 0.8] : i === 30 ? ["lightsnow", 0.4] : ["clearsky_day", 0];
  return { time: new Date(Date.parse("2026-12-23T23:00:00Z") + i * 3600000).toISOString(), data: { instant: { details: { air_temperature: i - 3.4, wind_speed: 2.1 } }, next_1_hours: { summary: { symbol_code: wet[0] }, details: { precipitation_amount: wet[1] } } } };
};
const json = { properties: { timeseries: Array.from({ length: 40 }, (_, i) => step(i)) } };
const w: Weather = { temp: 15, sky: "sun", wind: 2, high: 18, low: 12, wet: null, tomorrow: null };

describe("날씨", () => {
  it("예보에서 오늘과 내일을 추림", () => {
    const r = readForecast(json, NOW)!;
    expect([r.temp, r.sky, r.low, r.high]).toEqual([-3, "sun", -3, 12]);
    expect(r.wet).toEqual({ hour: 15, kind: "rain" });
    expect(r.tomorrow?.wet).toBe("snow");
  });
  it("모양이 다르거나 옛날 예보면 버림", () => {
    expect([readForecast(null), readForecast({ properties: {} }), readForecast(json, NOW + 5 * 86400000)]).toEqual([null, null, null]);
  });
  it("하늘", () => expect(["heavyrainandthunder", "lightsleet", "partlycloudy_night", "fair_day", "fog"].map(skyOf)).toEqual(["storm", "snow", "cloud", "sun", "fog"]));
  it("중요한 것부터 말함", () => {
    expect(weatherLines({ ...w, wet: { hour: 15, kind: "rain" } }, "부산", 9)[0]).toBe("부산, 오후 3시쯤 비 온대요. 우산 꼭!");
    expect(weatherLines({ ...w, temp: -7, low: -7, high: -2 }, "서울", 9)[0]).toContain("-7도");
    expect(weatherLines(w, "제주", 9)).toEqual(["제주 맑음, 15도! 산책하기 딱 좋아요"]);
  });
  it("하루 첫인사에 붙음", () => {
    const m = { path: "/home", hour: 8, day: "2027-03-02", bud: false, candies: 0, left: [], hello: true };
    expect(linesFor({ ...m, weather: ["서울 맑음!"] })).toEqual(["좋은 아침! 서울 맑음!"]);
    expect(linesFor({ ...m, party: occasionLines({ id: "xmas", left: 1 }), weather: ["서울 맑음!"] })).toEqual(["메리 크리스마스 이브! 서울 맑음!"]);
  });
});
