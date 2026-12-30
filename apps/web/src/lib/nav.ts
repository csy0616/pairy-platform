// 화면 지도: 아래 탭 다섯 개와, 탭마다 위쪽에 늘 같은 자리에 있는 갈래. 탭바 · 화면 제목이 같이 씀

export type SectionId = "home" | "album" | "camera" | "fam" | "card";
type Section = { label: string; /** 탭을 눌렀을 때 */ href: string; match: string[]; tabs: { href: string; label: string }[] };

export const SECTIONS: Record<SectionId, Section> = {
  home: { label: "홈", href: "/home", match: ["/home", "/fairy", "/steps", "/receipt", "/alerts"], tabs: [] },
  album: {
    label: "앨범", href: "/photos", match: ["/photos", "/photo", "/binder"],
    tabs: [{ href: "/photos", label: "사진" }, { href: "/binder/diary", label: "다이어리" }, { href: "/binder", label: "바인더" }],
  },
  camera: {
    label: "카메라", href: "/booth", match: ["/booth"],
    tabs: [{ href: "/booth", label: "스티커사진" }, { href: "/booth/id", label: "증명사진" }, { href: "/booth/pocha", label: "포카" }, { href: "/booth/pocha/id-card", label: "학생증" }],
  },
  fam: {
    label: "그룹", href: "/fam", match: ["/fam", "/friends", "/feed", "/u", "/post"],
    tabs: [{ href: "/fam", label: "그룹" }, { href: "/friends", label: "친구" }, { href: "/feed", label: "피드" }],
  },
  card: {
    label: "마이페이지", href: "/my", match: ["/card", "/nfc", "/my", "/settings", "/device"],
    tabs: [{ href: "/my", label: "마이페이지" }, { href: "/card", label: "명함" }, { href: "/nfc", label: "맞대기" }],
  },
};
export const SECTION_IDS = Object.keys(SECTIONS) as SectionId[];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);
export const sectionOf = (path: string): SectionId | null => SECTION_IDS.find((id) => SECTIONS[id].match.some((m) => under(path, m))) ?? null;

/** 로그인 전이거나, 급하거나, 아래에 다른 도구가 있는 화면. 나머지는 모두 탭바가 있음 */
const NO_BAR = [/^\/$/, /^\/fall(\/|$)/, /^\/(login|signup|start|auth|terms|privacy|monitor)(\/|$)/, /^\/booth\/[^/]+\/edit$/, /^\/receipt\/deco$/, /^\/fam\/[^/]+\/book\/./, /^\/booth\/beauty$/];
export const hasBar = (path: string) => !NO_BAR.some((re) => re.test(path)) && sectionOf(path) !== null;
