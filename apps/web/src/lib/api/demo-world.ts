import type { MiniMember } from "@/lib/types";

// demo.ts(가짜 백엔드 본체)의 상태를 기능별 데모 파일이 읽는 통로. 서로 import 하며 꼬이지 않게 등록 방식으로 둠
type World = {
  me: MiniMember;
  friends: (MiniMember & { friend_code: string; meet_count: number })[];
  fams: { id: string; name: string; owner_id: string; members: MiniMember[]; today_steps: number }[];
};

let read: (() => World) | null = null;
export const registerDemoWorld = (fn: () => World) => {
  read = fn;
};
export function demoWorld(): World {
  if (!read) throw new Error("demo.ts 가 먼저 불려야 해요");
  return read();
}
