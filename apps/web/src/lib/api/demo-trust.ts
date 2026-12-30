import { idbDel, idbKeys } from "@/lib/idb";
import type { BlockedUser, TrustApi } from "@/lib/types";
import { demoWorld } from "./demo-world";

const KEY = "pairy-demo-blocks";
const load = (): BlockedUser[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as BlockedUser[];
  } catch {
    return [];
  }
};
export const isDemoBlocked = (userId: string) => load().some((b) => b.user_id === userId);

/** 친구 끊기는 demo.ts 가 넘겨줌 (서로 import 하지 않게) */
export const demoTrust = (unfriend: (userId: string) => void): TrustApi => ({
  async blockUser(userId) {
    const nickname = demoWorld().friends.find((f) => f.user_id === userId)?.nickname ?? "알 수 없음";
    if (!isDemoBlocked(userId)) localStorage.setItem(KEY, JSON.stringify([{ user_id: userId, nickname, created_at: new Date().toISOString() }, ...load()]));
    unfriend(userId);
  },
  async unblockUser(userId) {
    localStorage.setItem(KEY, JSON.stringify(load().filter((b) => b.user_id !== userId)));
  },
  listBlocks: async () => load(),
  report: async () => {},
  async deleteMyAccount() {
    for (const k of await idbKeys("")) await idbDel(k);
    localStorage.clear();
  },
});
