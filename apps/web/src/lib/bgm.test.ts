import { describe, expect, it } from "vitest";
import { afterEnd, clockOf, findUrl, playable, readBgm, shuffled, sourceOf, trackName } from "./bgm";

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
  it("공유 글에서 주소를 꺼냄", () => {
    expect(findUrl("이거 들어 봐! https://youtu.be/abcdefghijk 최고")).toBe("https://youtu.be/abcdefghijk");
    expect(trackName({ title: "Ditto", artist: "NewJeans", url: "" })).toBe("Ditto - NewJeans");
  });
  it("틀 수 있는 다음 노래를 한 바퀴 돌며 찾음", () => {
    const list = [yt("aaaaaaaaaaa"), { title: "제목만", artist: "", url: "" }, yt("bbbbbbbbbbb")];
    expect(playable(list, 1)).toBe(2);
    expect(playable(list, 3)).toBe(0);
    expect(playable(list, -1, -1)).toBe(2);
    expect(playable([list[1]])).toBe(-1);
  });
  it("끝나면: 전체 반복 · 한 곡 반복 · 반복 안 함 · 섞어 듣기", () => {
    const list = [yt("aaaaaaaaaaa"), { title: "제목만", artist: "", url: "" }, yt("bbbbbbbbbbb")];
    expect([afterEnd(list, 0, "all", false, 0), afterEnd(list, 2, "all", false, 0)]).toEqual([2, 0]);
    expect([afterEnd(list, 0, "off", false, 0), afterEnd(list, 2, "off", false, 0)]).toEqual([2, -1]);
    expect(afterEnd(list, 2, "one", true, 0)).toBe(2);
    expect([shuffled(list, 0, 0.99), shuffled(list, 2, 0), shuffled([list[0]], 0, 0.5)]).toEqual([2, 0, 0]);
    expect([afterEnd([list[0]], 0, "all", false, 0), afterEnd([list[0]], 0, "off", false, 0)]).toEqual([0, -1]);
  });
  it("시각", () => expect([0, 83.4, 3725, NaN].map(clockOf)).toEqual(["0:00", "1:23", "1:02:05", "0:00"]));
});
