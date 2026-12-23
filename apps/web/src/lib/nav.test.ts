import { describe, expect, it } from "vitest";
import { SECTIONS, SECTION_IDS, hasBar, sectionOf } from "./nav";

describe("화면 지도", () => {
  it("갈래로 가도 같은 탭에 머묾", () => {
    for (const id of SECTION_IDS) for (const t of [SECTIONS[id], ...SECTIONS[id].tabs]) expect([t.href, sectionOf(t.href)]).toEqual([t.href, id]);
  });
  it("탭과 갈래 화면에는 모두 탭바가 있음", () => {
    for (const id of SECTION_IDS) for (const t of [SECTIONS[id], ...SECTIONS[id].tabs]) expect([t.href, hasBar(t.href)]).toEqual([t.href, true]);
    for (const p of ["/fam/new", "/photo/abc", "/receipt", "/friends/add", "/card/ABC123", "/fam/x/book", "/settings/theme"]) expect([p, hasBar(p)]).toEqual([p, true]);
  });
  it("급한 화면과 꾸미는 화면에는 없음", () => {
    for (const p of ["/", "/fall", "/fall/1/sent", "/start", "/login", "/booth/abc/edit", "/receipt/deco", "/fam/x/book/2026-12-23"]) expect([p, hasBar(p)]).toEqual([p, false]);
  });
  it("이름이 비슷한 주소를 헷갈리지 않음", () => {
    expect(sectionOf("/unknown")).toBeNull();
    expect(sectionOf("/u/ABC123")).toBe("fam");
  });
});
