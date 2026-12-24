/** 글에서 #태그 나누기. DB 의 post_tags() 와 같은 규칙: 띄어쓰기나 문장 부호 앞까지 */
const TAG = /#([^\s#.,!?()"':;/]{1,30})/g;
export type Piece = { text: string; tag?: string };
export function splitTags(text: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  for (const m of text.matchAll(TAG)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    out.push({ text: m[0], tag: m[1].toLowerCase() });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
export const tagsOf = (text: string | null) => [...new Set(splitTags(text ?? "").flatMap((p) => p.tag ?? []))];
