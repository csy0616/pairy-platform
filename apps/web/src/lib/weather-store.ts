"use client";

// 날씨를 볼 도시 (이 기기에만 저장)와 예보 받기

import { useEffect, useState, useSyncExternalStore } from "react";
import { isCity, type CityId, type Weather } from "./weather";

const KEY = "pairy-weather-city";
export type CityPick = CityId | "off";
const watchers = new Set<() => void>();
let pick: CityPick | null = null;
export const cityPick = (): CityPick => {
  if (pick === null)
    try {
      const v = localStorage.getItem(KEY);
      pick = v === "off" || isCity(v) ? v : "seoul";
    } catch {
      pick = "seoul";
    }
  return pick;
};
export function setCity(v: CityPick) {
  pick = v;
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* 이번만 */
  }
  watchers.forEach((f) => f());
}
const watch = (f: () => void) => {
  watchers.add(f);
  return () => watchers.delete(f);
};
export const useCity = () => useSyncExternalStore(watch, cityPick, () => "seoul" as CityPick);

let had: { city: CityId; at: number; w: Weather | null } | null = null;
/** 지금 날씨. 꺼 뒀거나 못 받으면 null (페어리는 다른 말을 함) */
export async function getWeather(): Promise<{ city: CityId; w: Weather } | null> {
  const city = cityPick();
  if (city === "off") return null;
  if (!had || had.city !== city || Date.now() - had.at > (had.w ? 30 : 5) * 60_000) {
    let w: Weather | null = null;
    try {
      const res = await fetch(`/api/weather?city=${city}`, { signal: AbortSignal.timeout(5000) });
      if (res.ok) w = (await res.json()) as Weather;
    } catch {
      /* 인터넷이 끊김 */
    }
    had = { city, at: Date.now(), w };
  }
  return had.w ? { city, w: had.w } : null;
}

/** 화면에 보여 줄 날씨. 도시를 바꾸거나 다시 돌아오면 새로 봄 */
export function useWeather() {
  const city = useCity();
  const [now, setNow] = useState<{ city: CityId; w: Weather } | null>(null);
  useEffect(() => {
    let gone = false;
    const look = () => !document.hidden && getWeather().then((v) => !gone && setNow(v));
    look();
    const t = setInterval(look, 10 * 60_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      gone = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", look);
    };
  }, [city]);
  return now;
}
