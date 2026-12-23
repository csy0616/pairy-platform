// 포트폴리오에 보여 줄 글자 정리 (화면과 나눠서 시험하기 쉽게)

/** 설명 끝에 적은 #React #Supabase 는 쓴 기술로 따로 보여 줌 */
export function splitStack(caption: string | null): { text: string; stack: string[] } {
  const all = (caption ?? "").trim();
  const tail = all.match(/(?:(?:^|\s)#[^\s#]+)+$/)?.[0] ?? "";
  return { text: all.slice(0, all.length - tail.length).trim(), stack: tail.split("#").map((t) => t.trim().replace(/,$/, "")).filter(Boolean) };
}

const HOSTS: [RegExp, string][] = [
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)gitlab\.com$/, "GitLab"],
  [/(^|\.)notion\.(so|site)$/, "Notion"],
  [/(^|\.)figma\.com$/, "Figma"],
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)behance\.net$/, "Behance"],
  [/(^|\.)(velog\.io|tistory\.com|medium\.com|brunch\.co\.kr|blog\.naver\.com)$/, "블로그"],
  [/(^|\.)(youtube\.com|youtu\.be|vimeo\.com)$/, "영상"],
  [/(^|\.)(apps\.apple\.com|play\.google\.com)$/, "앱 받기"],
];
/** 주소를 보고 어디로 가는 링크인지 */
export function linkLabel(url: string, other = "웹사이트") {
  try {
    const host = new URL(url).hostname;
    return HOSTS.find(([re]) => re.test(host))?.[1] ?? other;
  } catch {
    return other;
  }
}
