export type ReportKind = "user" | "photo" | "book_item" | "book_comment" | "post" | "post_comment";
export const REPORT_REASONS = {
  sexual: "성적이거나 불쾌한 내용",
  bullying: "괴롭힘 · 욕설",
  impersonation: "다른 사람 사칭",
  privacy: "허락 없이 올린 내 사진 · 정보",
  spam: "광고 · 도배",
  other: "그 밖의 이유",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;
export type ReportInput = { kind: ReportKind; targetId: string; contentId?: string | null; reason: ReportReason; detail?: string };
export type BlockedUser = { user_id: string; nickname: string; created_at: string };

export interface TrustApi {
  /** 친구도 끊기고 서로 다시 요청할 수 없음. 상대에게 알리지 않음 */
  blockUser(userId: string): Promise<void>;
  unblockUser(userId: string): Promise<void>;
  listBlocks(): Promise<BlockedUser[]>;
  report(input: ReportInput): Promise<void>;
  /** 되돌릴 수 없음. 끝나면 로그아웃까지 */
  deleteMyAccount(): Promise<void>;
}
