// DB 함수가 raise 하는 코드 -> 화면 문구
const MESSAGES: Record<string, string> = {
  NOT_AUTHENTICATED: "로그인이 필요해요.",
  FRIEND_CODE_NOT_FOUND: "그 번호를 가진 친구가 없어요.",
  CANNOT_ADD_SELF: "내 번호는 추가할 수 없어요.",
  REQUEST_ALREADY_SENT: "이미 친구 요청을 보냈어요.",
  REQUEST_NOT_FOUND: "요청을 찾을 수 없어요.",
  REQUEST_ALREADY_HANDLED: "이미 처리된 요청이에요.",
  FRIEND_NOT_FOUND: "친구를 찾을 수 없어요.",
  FAM_NAME_REQUIRED: "그룹 이름을 입력해 주세요.",
  TOO_MANY_FAMS: "그룹은 최대 10개까지 참여할 수 있어요.",
  INVITE_CODE_NOT_FOUND: "그룹 코드가 올바르지 않아요.",
  INVITE_CODE_EXPIRED: "만료된 그룹 코드예요. 방장에게 새 코드를 받아 주세요.",
  FAM_FULL: "그룹 인원이 가득 찼어요.",
  FAM_NOT_FOUND: "그룹을 찾을 수 없어요.",
  FAM_SIZE_BELOW_MEMBERS: "지금 멤버 수보다 적게 줄일 수 없어요. 먼저 멤버를 내보내 주세요.",
  INVALID_FAM_SIZE: "그룹 인원은 2~30명 사이로 정해 주세요.",
  INVALID_THEME: "고를 수 없는 테마예요.",
  INVALID_FAM_COLOR: "고를 수 없는 색이에요.",
  NOT_FAM_OWNER: "방장만 할 수 있어요.",
  USE_LEAVE_INSTEAD: "본인은 '그룹 나가기'를 눌러 주세요.",
  FALL_DETECTION_DISABLED: "낙상 감지가 꺼져 있어요. 위험 감지 설정에서 다시 켜 주세요.",
  ALERT_NOT_FOUND: "알림을 찾을 수 없어요.",
  ALERT_ALREADY_SENT: "이미 보호자에게 알림이 전송됐어요.",
  ALERT_NOT_ACTIVE: "이미 끝난 알림이에요.",
  INVALID_RESPONSE: "잘못된 응답이에요.",
  INVALID_STEP_GOAL: "걸음 목표는 1,000 ~ 50,000 사이로 정해 주세요.",
  INVALID_LOCATION: "위치 정보가 올바르지 않아요.",
  DEVICE_NOT_FOUND: "키링을 찾을 수 없어요.",
  TOO_MANY_DEVICES: "키링은 5개까지 등록할 수 있어요.",
  DEVICE_NAME_REQUIRED: "키링 이름을 입력해 주세요.",
  NICKNAME_REQUIRED: "이름을 입력해 주세요.",
  INVALID_HANDLE: "아이디는 영어 소문자 · 숫자 · 점(.) · 밑줄(_)로 2~30자예요.",
  HANDLE_TAKEN: "이미 쓰고 있는 아이디예요.",
  TOO_MANY_TAGS: "태그는 6개까지 넣을 수 있어요.",
  TEXT_TOO_LONG: "글자 수가 너무 많아요.",
  INVALID_URL: "주소가 올바르지 않아요.",
  PROFILE_NOT_FOUND: "프로필을 찾을 수 없어요.",
  BOOK_ITEM_NOT_FOUND: "이미 지워졌거나 바꿀 수 없는 스티커예요.",
  BOOK_PAGE_FULL: "이 페이지가 가득 찼어요. 하루에 80개까지 붙일 수 있어요.",
  BOOK_DAY_INVALID: "아직 오지 않은 날에는 붙일 수 없어요.",
  REPORT_LIMIT: "오늘은 신고를 더 보낼 수 없어요. 급한 일이면 문의 메일로 알려 주세요.",
  PHOTO_NOT_FOUND: "사진을 찾을 수 없어요.",
  PHOTO_LIMIT: "오늘은 사진을 더 저장할 수 없어요. 내일 다시 찍어 주세요.",
  TOO_MANY_PEOPLE: "같이 찍은 친구는 10명까지 넣을 수 있어요.",
  DIARY_PAGE_FULL: "오늘 장이 가득 찼어요. 붙인 것을 조금 지워 주세요.",
  NO_CANDY: "별사탕이 없어요. 할 일을 하나 해내면 받을 수 있어요.",
  PLAN_NOT_FOUND: "이미 지운 계획이에요.",
  PLAN_FUTURE_DAY: "아직 오지 않은 날이에요. 그날 눌러 주세요.",
  TOO_MANY_PLANS: "계획은 40개까지 적을 수 있어요. 끝난 것을 지워 주세요.",
  DIARY_FUTURE_DAY: "아직 오지 않은 날에는 쓸 수 없어요.",
  POST_NOT_FOUND: "지워졌거나 볼 수 없는 글이에요.",
  POST_EMPTY: "사진이나 글을 넣어 주세요.",
  POST_TOO_MANY_PHOTOS: "사진은 10장까지 올릴 수 있어요.",
  POST_LIMIT: "잠깐 쉬었다가 다시 올려 주세요.",
  POST_FRIENDS_ONLY: "친구가 나온 사진과 다이어리는 친구 공개로만 올릴 수 있어요.",
  COMMENT_REQUIRED: "댓글을 입력해 주세요.",
  COMMENT_NOT_FOUND: "이미 지워진 댓글이에요.",
  INVALID_PURPOSE: "고를 수 없는 용도예요.",
  STORAGE_FULL: "컴퓨터나 폰에 남은 공간이 부족해서 저장하지 못했어요. 파일을 조금 지우고 다시 눌러 주세요.",
  NETWORK: "인터넷 연결을 확인해 주세요.",
};

export class ApiError extends Error {
  code: string;
  constructor(code: string, message?: string) {
    super(message ?? MESSAGES[code] ?? "문제가 생겼어요. 잠시 후 다시 시도해 주세요.");
    this.code = code;
  }
}

export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  const raw =
    typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  // 브라우저는 디스크가 거의 차면 저장을 막음. 이름이나 문구가 브라우저마다 다름
  const name = typeof e === "object" && e && "name" in e ? String((e as { name: unknown }).name) : "";
  if (name === "QuotaExceededError" || /quota|disk is full|not enough space|Blob\/File data/i.test(raw)) return new ApiError("STORAGE_FULL");
  const code = Object.keys(MESSAGES).find((k) => raw.includes(k));
  if (code) return new ApiError(code);
  if (/fetch|network|Failed to fetch|Load failed/i.test(raw)) return new ApiError("NETWORK");
  console.error(e); // 무슨 일인지 개발자 도구에서 볼 수 있게
  return new ApiError("UNKNOWN");
}

export function errorMessage(e: unknown) {
  return toApiError(e).message;
}
