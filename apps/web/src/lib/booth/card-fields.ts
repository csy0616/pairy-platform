// 학생증 글자 칸: 카드마다 어디에 무엇을 쓸 수 있는지, 글자를 얼마나 크게 어디에 놓을지 (1200px 폭 기준)
//   적으면 옆에 인쇄된 글씨와 같은 크기로 바로 붙이고, 많으면 칸에 맞게 줄임

export type FieldKey = "no" | "grade" | "cls" | "name" | "year" | "month" | "day" | "second";
export type CardFields = Partial<Record<FieldKey, string>>;

/** left = 이름표 바로 옆에서 시작, right = 뒤에 오는 "학년 · 반 · 년" 바로 앞에 붙임, center = 점 사이 가운데 */
type Align = "left" | "right" | "center";
export type FieldSlot = { x1: number; x2: number; y: number; align: Align };
export type FieldMap = {
  /** 옆에 인쇄된 글씨 크기 */
  px: number;
  /** 인쇄된 글씨가 명조인 카드 */
  serif?: true;
  slots: Partial<Record<FieldKey, FieldSlot>>;
  /** 생년월일이 한 줄이고 "YYYY . MM . DD" 가 인쇄된 카드. 쓰면 그 자리(cover)를 지우고 씀 */
  date?: FieldSlot & { cover: [number, number, number, number] };
};

const left = (x1: number, x2: number, y: number): FieldSlot => ({ x1, x2, y, align: "left" });
const right = (x1: number, x2: number, y: number): FieldSlot => ({ x1, x2, y, align: "right" });
const school = (cls: [number, number]): FieldMap => ({
  px: 40,
  slots: {
    no: left(720, 1104, 268),
    grade: right(712, 779, 343),
    cls: right(cls[0], cls[1], 343),
    name: left(720, 1104, 419),
    year: right(712, 808, 494),
    month: right(857, 924, 494),
    day: right(971, 1039, 494),
    second: left(720, 1104, 570),
  },
});
/** 꾸민 카드는 원본 그림(760px)에서 잰 자리 */
const K = 1200 / 760;
const deco = (name: [number, number, number], date: [number, number, number, number, number, number, number] | null, second: [number, number, number]): FieldMap["slots"] => {
  const line = ([a, b, y]: [number, number, number]) => left((a + 3) * K, b * K, (y - 2.5) * K);
  const cell = (a: number, b: number, y: number): FieldSlot => ({ x1: a * K, x2: b * K, y: (y - 3) * K, align: "center" });
  return {
    name: line(name),
    second: line(second),
    ...(date && { year: cell(date[0], date[1], date[6]), month: cell(date[2], date[3], date[6]), day: cell(date[4], date[5], date[6]) }),
  };
};
export const FIELD_MAPS = {
  schoolKr: school([860, 928]),
  schoolJp: school([827, 895]),
  beotkkot: school([860, 928]),
  ouka: school([827, 895]),
  pearl: { px: 27, slots: deco([387, 664, 240], [450, 500, 508, 550, 558, 603, 270], [499, 664, 328]) },
  ribbon: {
    px: 28,
    slots: deco([446, 710, 223], null, [485, 710, 329]),
    date: { x1: 520 * K, x2: 708 * K, y: 254 * K, align: "center", cover: [546, 238, 672, 257].map((v) => v * K) as [number, number, number, number] },
  },
  angel: { px: 29, slots: deco([439, 669, 209], [513, 555, 566, 609, 620, 669, 241], [481, 669, 305]) },
  blacklace: { px: 29, slots: deco([436, 668, 209], [513, 554, 566, 608, 620, 668, 241], [481, 668, 304]) },
  darkcheck: { px: 29, slots: deco([443, 687, 200], [521, 566, 579, 623, 635, 687, 234], [485, 687, 302]) },
  flower: {
    px: 38,
    serif: true,
    slots: {
      name: left(176, 590, 350),
      second: left(176, 590, 550),
      year: { x1: 176, x2: 358, y: 450, align: "center" },
      month: { x1: 386, x2: 484, y: 450, align: "center" },
      day: { x1: 512, x2: 594, y: 450, align: "center" },
    },
  },
  silver: { px: 27, slots: deco([402, 690, 248], [466, 517, 527, 570, 580, 626, 280], [516, 690, 340]) },
} satisfies Record<string, FieldMap>;

export type Rect = { x: number; y: number; w: number; h: number };
export type PlacedText = { key: FieldKey | "date"; text: string; x: number; y: number; px: number; rect: Rect };

/** measure = 글자 크기 1px 일 때의 폭 */
export function layoutFields(map: FieldMap, fields: CardFields, measure: (text: string) => number): PlacedText[] {
  const value = (k: FieldKey) => fields[k]?.trim() ?? "";
  const fit = (text: string, s: FieldSlot) => Math.min(map.px, (s.x2 - s.x1) / (measure(text) || 1));
  const put = (key: PlacedText["key"], text: string, s: FieldSlot, px: number): PlacedText => {
    const w = measure(text) * px;
    const x = s.align === "left" ? s.x1 : s.align === "right" ? s.x2 - w : (s.x1 + s.x2 - w) / 2;
    return { key, text, x, y: s.y, px, rect: { x: x - 4, y: s.y - map.px * 1.05, w: w + 8, h: map.px * 1.36 } };
  };
  // 한 줄에 나눠 쓰는 숫자는 크기를 서로 맞춤
  const groups: FieldKey[][] = [["no"], ["grade", "cls"], ["name"], ["year", "month", "day"], ["second"]];
  return groups.flatMap((keys): PlacedText[] => {
    if (keys[0] === "year" && map.date) {
      const text = keys.map(value).filter(Boolean).join(" . ");
      if (!text) return [];
      const t = put("date", text, map.date, fit(text, map.date));
      const [x1, , x2] = map.date.cover;
      const x = Math.min(t.rect.x, x1);
      return [{ ...t, rect: { ...t.rect, x, w: Math.max(t.rect.x + t.rect.w, x2) - x } }];
    }
    const used = keys.flatMap((k) => {
      const s = map.slots[k];
      return s && value(k) ? [{ k, s, text: value(k) }] : [];
    });
    const px = Math.min(...used.map((u) => fit(u.text, u.s)));
    return used.map((u) => put(u.k, u.text, u.s, px));
  });
}

const digits = (v: string, n: number) => v.replace(/\D/g, "").slice(0, n);
/** 입력 다듬기: 숫자 칸은 숫자만, 월 · 일은 달력에 있는 값까지만 */
export function cleanField(key: FieldKey, v: string) {
  if (key === "year") return digits(v, 4);
  if (key === "month") return Number(digits(v, 2)) > 12 ? digits(v, 1) : digits(v, 2);
  if (key === "day") return Number(digits(v, 2)) > 31 ? digits(v, 1) : digits(v, 2);
  return v.slice(0, { no: 20, grade: 3, cls: 3, name: 20, second: 24 }[key]);
}
