import type { Card } from "./types";

/** 앱을 쓰는 목적. portfolio 면 명함을 눌렀을 때 바로 포트폴리오가 열림 */
export const PURPOSES = {
  friends: { label: "친구랑 놀기", desc: "사진, 피드, 그룹이 먼저 보여요" },
  portfolio: { label: "명함과 포트폴리오", desc: "내 명함을 누르면 작품이 바로 펼쳐져요" },
} as const;
export type Purpose = keyof typeof PURPOSES;

/** 화면의 동그라미에 넣을 사진과, 내가 저장한 이름 · 메모 (alias · memo · note_photo_id 는 나만 보임) */
export type Person = { user_id: string; avatar_url: string | null; note_photo_url: string | null; note_photo_id: string | null; alias: string | null; memo: string | null };
export type FriendNoteInput = { alias: string; memo: string; photoId: string | null };

export const CAPTION_MAX = 1000;
export const POST_PHOTOS_MAX = 10;
/** 글에 붙은 사진 한 장 */
export type PostPhoto = { id: string; url: string; width: number; height: number };
/** feed 피드(글만 있어도 됨) · work 포트폴리오 작품 */
export type PostKind = "feed" | "work";
export type PostAudience = "friends" | "everyone";
export type Post = {
  id: string;
  owner_id: string;
  nickname: string;
  friend_code: string;
  /** 넘겨 보는 순서대로. 글만 올렸으면 빈 배열 */
  photos: PostPhoto[];
  kind: PostKind;
  audience: PostAudience;
  title: string | null;
  caption: string | null;
  link: string | null;
  created_at: string;
  like_count: number;
  liked: boolean;
  comment_count: number;
};
export type PostInput = { photoIds: string[]; kind: PostKind; audience: PostAudience; title?: string; caption?: string; link?: string };
export type PostComment = { id: string; user_id: string; nickname: string; body: string; created_at: string };

export type SocialProfile = {
  card: Card;
  purpose: Purpose;
  avatar_url: string | null;
  stats: { posts: number; friends: number; meets: number };
  is_me: boolean;
  posts: Post[];
};

export interface SocialApi {
  /** 친구 번호로 프로필 열기 (없거나 차단됐으면 null) */
  getProfile(friendCode: string): Promise<SocialProfile | null>;
  /** 나와 친구들의 피드, 최신순. before = 마지막으로 받은 글의 created_at */
  listFeed(before?: string, /** # 없이 */ tag?: string): Promise<Post[]>;
  createPost(input: PostInput): Promise<void>;
  /** 내 글의 글만 고침 */
  updatePost(postId: string, caption: string): Promise<void>;
  deletePost(postId: string): Promise<void>;
  /** 지금 좋아요 수 */
  likePost(postId: string, on: boolean): Promise<number>;
  listPostComments(postId: string): Promise<PostComment[]>;
  addPostComment(postId: string, body: string): Promise<void>;
  /** 쓴 사람이나 글 주인만 */
  deletePostComment(commentId: string): Promise<void>;
  setAvatar(photoId: string | null): Promise<void>;
  setPurpose(purpose: Purpose): Promise<void>;
  /** 나 · 친구 · 같은 그룹 중 사진이나 메모가 있는 사람만 */
  listPeople(): Promise<Person[]>;
  saveFriendNote(friendId: string, note: FriendNoteInput): Promise<void>;
}
