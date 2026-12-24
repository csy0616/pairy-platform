// 꾸민 단계 목록에 쓰는 이름: 앞뒤 모습을 견줘서 무엇을 했는지 한 줄로

type Any = { id: string; kind: string; x: number; y: number; size: number; rotation: number; flip?: boolean };
type Page = { items: readonly Any[]; strokes: readonly unknown[] };

const NAME: Record<string, string> = { sticker: "스티커", text: "글씨", doodle: "낙서", photo: "사진", tape: "테이프", memo: "메모", ticket: "티켓", receipt: "영수증" };
const nameOf = (i: Any) => (i.kind === "text" && "text" in i ? `글씨 "${String(i.text).split("\n")[0].slice(0, 8)}"` : (NAME[i.kind] ?? "장식"));

/** 달라진 것이 없으면 null */
export function sayDeco(a: Page, b: Page): string | null {
  if (a.items === b.items && a.strokes === b.strokes) return null;
  if (a.items.length + a.strokes.length > 1 && !b.items.length && !b.strokes.length) return "모두 지우기";
  if (b.strokes.length > a.strokes.length) return "펜으로 그리기";
  if (b.strokes.length < a.strokes.length) return b.strokes.length ? "펜 한 획 지우기" : "펜 모두 지우기";
  const had = new Map(a.items.map((i) => [i.id, i]));
  const has = new Set(b.items.map((i) => i.id));
  const added = b.items.filter((i) => !had.has(i.id));
  const gone = a.items.filter((i) => !has.has(i.id));
  if (added.length) return added.length === 1 ? `${nameOf(added[0])} 붙이기` : `${added.length}개 붙이기`;
  if (gone.length) return gone.length === 1 ? `${nameOf(gone[0])} 지우기` : `${gone.length}개 지우기`;
  const changed = b.items.filter((i) => had.get(i.id) !== i);
  if (!changed.length) return "앞뒤 순서 바꾸기";
  const [now] = changed;
  const was = had.get(now.id)!;
  const turned = !!was.flip !== !!now.flip;
  const sized = was.size !== now.size;
  const moved = was.x !== now.x || was.y !== now.y;
  const what = nameOf(now);
  const rest = Object.keys(now).some((k) => !["x", "y", "size", "rotation", "flip"].includes(k) && now[k as keyof Any] !== was[k as keyof Any]);
  if (rest) return `${what} 고치기`;
  if (turned) return `${what} 뒤집기`;
  if (sized) return `${what} 크기 바꾸기`;
  if (moved) return `${what} 옮기기`;
  if (was.rotation !== now.rotation) return `${what} 돌리기`;
  return `${what} 고치기`;
}
