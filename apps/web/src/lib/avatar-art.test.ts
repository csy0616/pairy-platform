import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { AVATAR_STICKERS, avatarArt } from "./avatar-art";

const file = (p: string) => existsSync(new URL(`../../public/${p}`, import.meta.url));
it("기본 프로필 그림이 모두 있고, 같은 사람은 늘 같은 그림", () => {
  for (const s of AVATAR_STICKERS) expect(file(`stickers/${s}.webp`)).toBe(true);
  for (let i = 0; i < 40; i++) expect(file(`backgrounds/${avatarArt(`u${i}`).back}.webp`)).toBe(true);
  expect(avatarArt("u-jiwoo")).toEqual(avatarArt("u-jiwoo"));
});
