import type { MiniMember } from "./types";

/** booth 네컷 · id 증명사진 · pocha 포카 · student 학생증 카드 · receipt 꾸민 영수증 · upload 갤러리에서 바로 올린 것 (앨범에는 안 나옴) · diary 다이어리 한 장 */
export type PhotoKind = "booth" | "id" | "pocha" | "student" | "receipt" | "upload" | "diary";

export type Photo = {
  id: string;
  owner_id: string;
  kind: PhotoKind;
  width: number;
  height: number;
  has_original: boolean;
  created_at: string;
  /** 잠깐만 열리는 주소 (비공개 버킷). 저장하지 말고 그때그때 새로 받기 */
  url: string;
  /** 찍은 사람 + 같이 찍은 사람 */
  people: MiniMember[];
  is_mine: boolean;
  /** 내 앨범에서 숨겼는지 (같이 찍힌 사람만) */
  hidden: boolean;
};

export type SavePhotoInput = {
  blob: Blob;
  /** 꾸미기 · 보정 전 원본. 찍은 사람만 볼 수 있음 */
  original?: Blob | null;
  kind: PhotoKind;
  width: number;
  height: number;
  /** 같이 찍은 친구 (친구만 가능) */
  peopleIds?: string[];
};

/** 방금 키링이나 NFC로 맞댄 친구 */
export type RecentMeet = { friend_id: string; nickname: string; meet_count: number; met_at: string };

export interface PhotosApi {
  savePhoto(input: SavePhotoInput): Promise<Photo>;
  /** 이어서 꾸민 그림으로 바꿈 (내 사진만). 번호가 그대로라 다이어리 · 피드에 붙인 것도 같이 바뀜 */
  replacePhoto(photoId: string, next: Pick<SavePhotoInput, "blob" | "original">): Promise<void>;
  /** 내 앨범: 내가 찍은 것 + 같이 찍힌 것 (최신순) */
  listPhotos(kinds?: PhotoKind[]): Promise<Photo[]>;
  getPhoto(photoId: string): Promise<Photo | null>;
  /** 원본 주소 (찍은 사람만, 없으면 null) */
  getOriginalUrl(photoId: string): Promise<string | null>;
  hidePhoto(photoId: string, hidden: boolean): Promise<void>;
  deletePhoto(photoId: string): Promise<void>;
  /** 바인더에 끼운 스티커사진 · 증명사진 (먼저 끼운 것부터) */
  listBinderPhotos(): Promise<Photo[]>;
  putInBinder(photoId: string, on: boolean): Promise<void>;
  recentMeets(): Promise<RecentMeet[]>;
}
