import { describe, expect, it } from "vitest";
import { linkLabel, splitStack } from "./portfolio";

describe("포트폴리오 글자 정리", () => {
  it("설명 끝의 #기술만 떼어 냄", () => {
    expect(splitStack("버스 도착을 알려 줘요 #React #Node.js")).toEqual({ text: "버스 도착을 알려 줘요", stack: ["React", "Node.js"] });
    expect(splitStack("#1 등을 한 작업이에요")).toEqual({ text: "#1 등을 한 작업이에요", stack: [] });
    expect(splitStack("C#으로 만들었어요")).toEqual({ text: "C#으로 만들었어요", stack: [] });
    expect(splitStack("#Go")).toEqual({ text: "", stack: ["Go"] });
    expect(splitStack(null)).toEqual({ text: "", stack: [] });
  });
  it("링크 이름", () => {
    expect(linkLabel("https://github.com/a/b")).toBe("GitHub");
    expect(linkLabel("https://team.notion.site/x")).toBe("Notion");
    expect(linkLabel("https://notgithub.com")).toBe("웹사이트");
    expect(linkLabel("이상한 주소", "보기")).toBe("보기");
  });
});
