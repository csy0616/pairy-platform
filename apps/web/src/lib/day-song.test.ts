import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/api", () => ({ api: {} }));
import { songsOf, withSong } from "./day-song";

describe("영수증 추천 음악", () => {
  const bgm = [{ title: "", artist: "", url: "https://youtu.be/abcdefghijk" }, { title: "첫눈", artist: "페어리", url: "" }, { title: "밤 산책", artist: "", url: "" }];
  it("그날 BGM 에서 제목 있는 노래", () => expect([songsOf(bgm), songsOf(undefined)]).toEqual([["첫눈 - 페어리", "밤 산책"], []]));
  it("직접 적은 게 먼저, 비우면 BGM", () => {
    const goals = [{ name: "운동", percent: 50 }];
    expect(withSong({ goals, song: "내 노래" }, ["첫눈"])?.song).toBe("내 노래");
    expect(withSong({ goals, song: " " }, ["첫눈"])).toEqual({ goals, song: "첫눈" });
    expect(withSong(null, ["첫눈"])).toEqual({ goals: [], song: "첫눈" });
    expect(withSong(null, [])).toBeNull();
  });
});
