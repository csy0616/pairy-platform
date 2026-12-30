// 기념일: 언제인지, 무엇이 내리는지, 페어리가 뭐라고 하는지. 생일은 직접 넣은 날

export type Fx = "snow" | "rain" | "hearts" | "candy" | "confetti" | "petal" | "leaf";
export type Hat = "santa" | "heart" | "candy" | "cone" | "witch" | "pin";
/** 갈아입는 옷. 그림은 /fairy/키링-옷.png */
export type Suit = "santa" | "hanbok" | "witch";
export type Decor = "tree" | "balloon" | "lolly" | "cake" | "pumpkin" | "lantern";
export type GiftId = "xmas" | "love" | "white" | "party" | "moon";
type Occ = {
  name: string;
  /** 며칠 전부터 알릴지 */
  lead: number;
  /** 카드에 필기체로 */
  title: string;
  hello: string;
  /** 카드에 미리 적어 두는 말 */
  card: string;
  fx: Fx;
  hat: Hat;
  suit?: Suit;
  decor: Decor;
  gift: GiftId;
  lines: string[];
  /** 기다리는 동안 */
  soon: string[];
};
export const OCCASIONS = {
  newyear: { name: "새해", lead: 6, title: "Happy New Year", hello: "새해 복 많이 받아요!", card: "새해 복 많이 받아요.\n올해도 잘 부탁해요!", fx: "confetti", hat: "cone", decor: "balloon", gift: "moon", lines: ["올해도 잘 부탁해요!", "올해 첫 응원은 제가 할게요. 파이팅!"], soon: ["올해 제일 좋았던 날은 언제였어요?", "내년에도 같이 놀 거죠?"] },
  seollal: { name: "설날", lead: 3, title: "Happy New Year", hello: "설날이에요. 새해 복 많이 받아요!", card: "새해 복 많이 받으세요.\n맛있는 거 많이 먹어요!", fx: "petal", hat: "pin", suit: "hanbok", decor: "lantern", gift: "moon", lines: ["떡국 몇 그릇 먹었어요?", "세뱃돈 대신 별가루예요. 받아요!"], soon: ["설날 떡국 생각에 벌써 배고파요"] },
  valentine: { name: "발렌타인데이", lead: 7, title: "Be My Valentine", hello: "해피 발렌타인데이!", card: "늘 고마워요.\n초콜릿보다 달콤한 하루 보내요!", fx: "hearts", hat: "heart", decor: "balloon", gift: "love", lines: ["초콜릿은 원래 나눠 먹는 거예요. 아시죠?", "제 마음도 받아요. 뿅!"], soon: ["초콜릿, 누구 줄 거예요?", "나를 위한 초콜릿도 꼭 챙겨요"] },
  white: { name: "화이트데이", lead: 7, title: "Sweet White Day", hello: "해피 화이트데이!", card: "사탕처럼 달콤한 하루 보내요.\n고마워요!", fx: "candy", hat: "candy", decor: "lolly", gift: "white", lines: ["사탕 하나 줄까요? 별사탕이지만요", "오늘 하루는 당 충전 완료!"], soon: ["사탕 고르는 재미가 있는 주예요"] },
  chuseok: { name: "추석", lead: 3, title: "Full Moon Wishes", hello: "즐거운 추석 보내요!", card: "보름달처럼 넉넉한\n추석 보내요!", fx: "leaf", hat: "pin", suit: "hanbok", decor: "lantern", gift: "moon", lines: ["보름달 보고 소원 빌었어요?", "송편은 깨 들어간 게 최고죠?"], soon: ["보름달이 점점 동그래지고 있어요"] },
  halloween: { name: "할로윈", lead: 7, title: "Happy Halloween", hello: "해피 할로윈! 안 놀랐죠?", card: "사탕 안 주면 장난칠 거예요!\n해피 할로윈!", fx: "leaf", hat: "witch", suit: "witch", decor: "pumpkin", gift: "party", lines: ["사탕 주세요! 안 주면 간지럽힐 거예요", "저 지금 마녀 같아요? 요정이에요"], soon: ["할로윈에 뭐로 변신할 거예요?"] },
  xmas: { name: "크리스마스", lead: 24, title: "Merry Christmas", hello: "메리 크리스마스!", card: "메리 크리스마스!\n따뜻하고 반짝이는 하루 보내요.", fx: "snow", hat: "santa", suit: "santa", decor: "tree", gift: "xmas", lines: ["선물은 저예요. 짠!", "오늘은 하루 종일 캐럴이에요"], soon: ["캐럴 들을 때 됐어요. BGM 넣을까요?", "트리 꾸몄어요? 제 방엔 있어요!", "산타 할아버지, 여기 착한 사람 있어요!"] },
  birthday: { name: "생일", lead: 7, title: "Happy Birthday", hello: "생일 축하해요!", card: "오늘은 내 생일!\n축하해 줘서 고마워요.", fx: "confetti", hat: "cone", decor: "cake", gift: "party", lines: ["오늘의 주인공이다!", "태어나 줘서 고마워요", "케이크 큰 조각은 주인공 거예요!"], soon: ["생일 케이크는 무슨 맛으로 할까요?", "곧 주인공 되는 날이에요!"] },
} as const satisfies Record<string, Occ>;
export type OccId = keyof typeof OCCASIONS;

// 음력은 해마다 달라서 적어 둠 (한국 기준)
const LUNAR: Record<number, [seollal: string, chuseok: string]> = { 2026: ["02-17", "09-25"], 2027: ["02-07", "09-15"], 2028: ["01-27", "10-03"], 2029: ["02-13", "09-22"], 2030: ["02-03", "09-12"], 2031: ["01-23", "10-01"], 2032: ["02-11", "09-19"], 2033: ["01-31", "09-08"], 2034: ["02-19", "09-27"], 2035: ["02-08", "09-16"], 2036: ["01-28", "10-04"] };
const FIXED: Partial<Record<OccId, string>> = { newyear: "01-01", valentine: "02-14", white: "03-14", halloween: "10-31", xmas: "12-25" };

export const isBirthday = (v: unknown): v is string => typeof v === "string" && /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) && new Date(`2028-${v}T00:00:00Z`).toISOString().slice(5, 10) === v;

function dateIn(id: OccId, year: number, birthday: string | null): string | null {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const md = id === "birthday" ? (birthday === "02-29" && !leap ? "02-28" : birthday) : id === "seollal" ? LUNAR[year]?.[0] : id === "chuseok" ? LUNAR[year]?.[1] : FIXED[id];
  return md ? `${year}-${md}` : null;
}

/** left = 며칠 남았는지. 0 이면 오늘 */
export type Near = { id: OccId; left: number };
/** 가장 가까운 기념일. 알릴 때가 아니면 null. 같은 날이면 생일이 먼저 */
export function nearOccasion(day: string, birthday: string | null): Near | null {
  const now = Date.parse(`${day}T00:00:00Z`);
  const year = Number(day.slice(0, 4));
  const all: Near[] = [];
  for (const id of Object.keys(OCCASIONS) as OccId[])
    for (const y of [year, year + 1]) {
      const d = dateIn(id, y, birthday);
      const left = d ? Math.round((Date.parse(`${d}T00:00:00Z`) - now) / 86400000) : -1;
      if (left >= 0 && left <= OCCASIONS[id].lead) all.push({ id, left });
    }
  return all.sort((a, b) => a.left - b.left || Number(b.id === "birthday") - Number(a.id === "birthday"))[0] ?? null;
}
/** 당일 (크리스마스는 이브부터) */
export const isToday = (n: Near | null) => !!n && (n.left === 0 || (n.id === "xmas" && n.left === 1));
/** 옷은 사흘 전부터. 크리스마스는 12월 내내 */
export const suitOf = (n: Near | null): Suit | null => {
  const o: Occ | null = n && OCCASIONS[n.id];
  return (o?.suit && (n!.id === "xmas" || n!.left <= 3) && o.suit) || null;
};
export const helloOf = (n: Near) => (n.id === "xmas" && n.left === 1 ? "메리 크리스마스 이브!" : OCCASIONS[n.id].hello);

/** 페어리가 할 말. 당일이면 첫 번째가 인사 */
export function occasionLines(n: Near | null): { hello: string | null; lines: string[] } {
  if (!n) return { hello: null, lines: [] };
  const o = OCCASIONS[n.id];
  if (isToday(n)) return { hello: helloOf(n), lines: [helloOf(n), ...o.lines] };
  return { hello: null, lines: [n.left === 1 ? `내일이 ${o.name}이에요!`.replace("새해이에요", "새해예요").replace("데이이에요", "데이예요").replace("크리스마스이에요", "크리스마스예요") : `${o.name}까지 ${n.left}일!`, ...o.soon] };
}
