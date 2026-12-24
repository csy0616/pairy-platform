// 그룹 스티커북 (하루 한 페이지)

/** 자리: x · y 는 페이지 크기의 0~1(가운데 기준), size 는 페이지 가로의 비율, rotation 은 도(°) */
export type BookPlacement = { x: number; y: number; size: number; rotation: number };

export type BookReceipt = { nickname: string; steps: number; km: number; points: number };
export type BookContent =
  | { kind: "photo"; photo_id: string; aspect: number; /** 사진 필터 */ tone?: string }
  /** style 이 있으면 메모지 · 폴더, 없으면 예전 색종이. 글이 없으면 text 는 빈칸 하나 */
  | { kind: "text"; text: string; color: string; style?: string; tint?: string; title?: string }
  | { kind: "sticker"; sticker: string }
  | { kind: "receipt"; receipt: BookReceipt; form?: "receipt" | "ticket"; tint?: string };

export type BookReaction = "heart" | "sparkle";
export type BookComment = { id: string; user_id: string; nickname: string; body: string; created_at: string };

export type BookItem = BookPlacement &
  BookContent & {
    id: string;
    author_id: string;
    author_name: string;
    /** 사진일 때 잠깐만 열리는 주소 */
    url: string | null;
    hearts: number;
    sparkles: number;
    my_reactions: BookReaction[];
    comments: BookComment[];
  };

export type BookPage = { items: BookItem[]; steps: number; meets: [string, string][] };
export type BookDay = { day: string; item_count: number };

export interface BookApi {
  listBookDays(famId: string): Promise<BookDay[]>;
  getBookPage(famId: string, day: string): Promise<BookPage>;
  addBookItem(famId: string, day: string, item: BookPlacement & BookContent): Promise<string>;
  moveBookItem(itemId: string, p: BookPlacement): Promise<void>;
  /** 내가 붙인 것의 글 · 필터 · 모양 고치기 */
  editBookItem(itemId: string, content: BookContent): Promise<void>;
  removeBookItem(itemId: string): Promise<void>;
  /** 이미 눌렀으면 취소 */
  toggleBookReaction(itemId: string, kind: BookReaction): Promise<void>;
  addBookComment(itemId: string, body: string): Promise<void>;
  removeBookComment(commentId: string): Promise<void>;
  removeMyBookPhotos(famId: string): Promise<void>;
  /** 페이지가 바뀌면 onChange, 같이 보고 있는 멤버가 바뀌면 onPeople(나를 뺀 이름들). 반환값으로 나가기 */
  joinBookPage(famId: string, day: string, me: { id: string; nickname: string }, onChange: () => void, onPeople: (names: string[]) => void): () => void;
}
