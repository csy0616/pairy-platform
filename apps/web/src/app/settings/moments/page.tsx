"use client";

// 페어리와 기념일: 깜짝 방문, 날씨, 화면에 내리는 눈과 비, 기념일, 내 생일

import { useRouter } from "next/navigation";
import { SettingsGroup, SettingsItem } from "@/components/SettingsList";
import { Toggle, TopBar } from "@/components/ui";
import { PACES, setPace, usePace, type Pace } from "@/lib/fairy-visit";
import { setGiftDone, setSeason, useGiftDone, useOccasion, useSeason } from "@/lib/occasion-store";
import { OCCASIONS, isToday } from "@/lib/occasions";
import { CITIES, type CityId } from "@/lib/weather";
import { setCity, useCity, type CityPick } from "@/lib/weather-store";

const SELECT = "h-11 rounded-[6px] bg-ink/6 px-3 text-[15px] font-semibold";
const two = (n: number) => String(n).padStart(2, "0");
const daysIn = (m: number) => new Date(Date.UTC(2028, m, 0)).getUTCDate(); // 2월은 29일까지

export default function MomentsPage() {
  const pace = usePace();
  const city = useCity();
  const season = useSeason();
  const near = useOccasion();
  const gone = useGiftDone(near?.id);
  const router = useRouter();
  const [m, d] = season.birthday?.split("-").map(Number) ?? [0, 0];
  const birth = (month: number, day: number) => setSeason({ birthday: month ? `${two(month)}-${two(Math.min(day || 1, daysIn(month)))}` : null });
  return (
    <main className="px-5 pb-6">
      <TopBar back="/my" title="페어리와 기념일" className="-mx-5" />
      <SettingsGroup title="페어리">
        <SettingsItem title="페어리 깜짝 방문" desc={{ some: "하루 세 번까지. 돌려보내면 그날은 쉬어요", once: "하루 첫인사만 하고 가요", off: "페어리 방에서만 만나요" }[pace]}>
          <select aria-label="페어리 깜짝 방문" value={pace} onChange={(e) => setPace(e.target.value as Pace)} className={SELECT}>
            {(Object.keys(PACES) as Pace[]).map((p) => (
              <option key={p} value={p}>
                {PACES[p]}
              </option>
            ))}
          </select>
        </SettingsItem>
      </SettingsGroup>

      <SettingsGroup title="날씨">
        <SettingsItem
          title="날씨 볼 곳"
          desc={
            <>
              예보{" "}
              <a href="https://api.met.no/" target="_blank" rel="noreferrer" className="underline underline-offset-2">
                MET Norway
              </a>{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/deed.ko" target="_blank" rel="noreferrer" className="underline underline-offset-2">
                CC BY 4.0
              </a>
            </>
          }
        >
          <select aria-label="날씨 볼 곳" value={city} onChange={(e) => setCity(e.target.value as CityPick)} className={SELECT}>
            {(Object.keys(CITIES) as CityId[]).map((c) => (
              <option key={c} value={c}>
                {CITIES[c][0]}
              </option>
            ))}
            <option value="off">안 받기</option>
          </select>
        </SettingsItem>
        <SettingsItem title="화면에 날씨 효과" desc="눈이나 비가 오면 화면에도 내려요. 기념일에는 눈이나 하트가 내려요">
          <Toggle label="화면에 날씨 효과" checked={season.sky} onChange={(sky) => setSeason({ sky })} />
        </SettingsItem>
      </SettingsGroup>

      <SettingsGroup title="기념일">
        <SettingsItem title="기념일 챙기기" desc={near ? `${OCCASIONS[near.id].name}${isToday(near) ? ", 지금이에요" : `까지 ${near.left}일`}` : "크리스마스, 새해, 설날, 발렌타인데이, 화이트데이, 추석, 할로윈"}>
          <Toggle label="기념일 챙기기" checked={season.party} onChange={(party) => setSeason({ party })} />
        </SettingsItem>
        {near && gone && (
          <SettingsItem title={isToday(near) ? "오늘 선물" : "기념일 카드"} desc="확인해서 홈에서 접어 뒀어요">
            <button
              onClick={() => {
                setGiftDone(near.id, false);
                router.push("/home");
              }}
              className="key key-sm h-11 px-4 text-[14px] font-semibold"
            >
              다시 보기
            </button>
          </SettingsItem>
        )}
        {season.party && (
          <SettingsItem title="내 생일" desc="이 기기에만 저장돼요">
            <span className="flex gap-1.5">
              <select aria-label="태어난 달" value={m} onChange={(e) => birth(Number(e.target.value), d)} className={SELECT}>
                <option value={0}>월</option>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}월
                  </option>
                ))}
              </select>
              {m > 0 && (
                <select aria-label="태어난 날" value={d} onChange={(e) => birth(m, Number(e.target.value))} className={SELECT}>
                  {Array.from({ length: daysIn(m) }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}일
                    </option>
                  ))}
                </select>
              )}
            </span>
          </SettingsItem>
        )}
      </SettingsGroup>
    </main>
  );
}
