import { describe, expect, it } from "vitest";
import { findUrl, playUrl, readBgm, sourceOf, trackName } from "./bgm";

const yt = (id: string) => ({ title: id, artist: "", url: `https://youtu.be/${id}` });

describe("다이어리 BGM", () => {
  it("유튜브 노래 · 플리 주소를 알아봄", () => {
    for (const u of ["https://www.youtube.com/watch?v=abcdefghijk&t=3", "https://youtu.be/abcdefghijk?si=x", "https://music.youtube.com/watch?v=abcdefghijk", "https://m.youtube.com/shorts/abcdefghijk"]) expect(sourceOf(u)?.video).toBe("abcdefghijk");
    expect(sourceOf("https://www.youtube.com/playlist?list=PLabcdefghij123")?.embed).toContain("videoseries?autoplay=1&playsinline=1&list=PLabcdefghij123");
  });
  it("스포티파이 · 애플 뮤직도 그 자리에서 틂", () => {
    expect(sourceOf("https://open.spotify.com/intl-ko/playlist/37i9dQZF1DX0XUsuxWHRQd?si=1")?.embed).toBe("https://open.spotify.com/embed/playlist/37i9dQZF1DX0XUsuxWHRQd?autoplay=1");
    expect(sourceOf("https://music.apple.com/kr/album/ditto/1657869377?i=1657869393")?.embed).toBe("https://embed.music.apple.com/kr/album/ditto/1657869377?i=1657869393");
  });
  it("멜론은 링크로만, 위험한 주소는 버림", () => {
    expect(sourceOf("https://www.melon.com/song/detail.htm?songId=1")).toMatchObject({ name: "멜론", embed: null });
    for (const u of ["javascript:alert(1)", "data:text/html,x", "그냥 글"]) expect(sourceOf(u)).toBeNull();
    expect(sourceOf("https://youtube.com.evil.kr/watch?v=abcdefghijk")?.embed).toBeNull();
    expect(readBgm([{ title: "a", url: "javascript:alert(1)" }, { url: 3 }, null])).toEqual([{ title: "a", artist: "", url: "" }]);
  });
  it("공유 글에서 주소를 꺼내고, 유튜브는 다음 곡까지 이어서 틂", () => {
    expect(findUrl("이거 들어 봐! https://youtu.be/abcdefghijk 최고")).toBe("https://youtu.be/abcdefghijk");
    const list = [yt("aaaaaaaaaaa"), { title: "멜론", artist: "", url: "https://www.melon.com/x" }, yt("bbbbbbbbbbb")];
    expect(playUrl(list, 0)).toContain("&playlist=bbbbbbbbbbb");
    expect(playUrl(list, 1)).toBeNull();
    expect(trackName({ title: "Ditto", artist: "NewJeans", url: "" })).toBe("Ditto - NewJeans");
  });
});
