import type {
  AlertDetail,
  AlertKind,
  AlertRecipient,
  AlertSource,
  BinderCard,
  Card,
  CardInput,
  CardTheme,
  ReceiptData,
  Device,
  DeviceSecret,
  EmergencyAlert,
  Fam,
  FamColor,
  FamMember,
  FamPreview,
  FamStats,
  FamSummary,
  FamTheme,
  Friend,
  FriendSource,
  HomeData,
  Profile,
  RecipientStatus,
  SafetySettings,
  StepsData,
} from "./types";
import type { BookApi } from "./book";
import type { DiaryApi } from "./diary";
import type { FairyApi } from "./fairy";
import type { NotificationsApi } from "./notifications";
import type { PhotosApi } from "./photos";
import type { SocialApi } from "./social";
import type { TrustApi } from "./trust";

export type GeoInput = { lat: number; lng: number; accuracy?: number | null; address?: string | null };

/** 그룹 설정: 넘긴 값만 바뀜 */
export type UpdateFamInput = Partial<{ name: string; color: FamColor; max_members: number }>;

export type CreateFamInput = { name: string; color: FamColor; memberIds: string[] };

/** 화면은 이 인터페이스만 사용한다. (Supabase 구현 / 데모 구현 교체 가능) */
export interface PairyApi extends PhotosApi, BookApi, DiaryApi, FairyApi, TrustApi, SocialApi, NotificationsApi {
  mode: "supabase" | "demo";

  getMe(): Promise<Profile>;
  getHome(): Promise<HomeData>;

  // 걸음 수 (키링 -> daily_steps -> 실시간)
  getSteps(): Promise<StepsData>;
  setStepGoal(goal: number): Promise<number>;
  /** 오늘 걸음 수가 바뀔 때마다 호출. 반환값으로 구독 해제 */
  subscribeSteps(onSteps: (steps: number, updatedAt: string) => void): () => void;

  // 친구
  listFriends(): Promise<Friend[]>;
  searchProfiles(query: string): Promise<Profile[]>;
  sendFriendRequest(friendCode: string, source?: FriendSource): Promise<{ status: "pending" | "accepted" }>;
  respondFriendRequest(friendshipId: string, accept: boolean): Promise<void>;
  toggleFavorite(friendshipId: string): Promise<boolean>;
  removeFriend(friendshipId: string): Promise<void>;

  // 그룹
  listMyFams(): Promise<FamSummary[]>;
  createFam(input: CreateFamInput): Promise<Fam>;
  getFam(famId: string): Promise<{ fam: Fam; members: FamMember[]; stats: FamStats }>;
  /** 방장만. 인원은 지금 멤버 수보다 적게 줄일 수 없음 */
  updateFam(famId: string, input: UpdateFamInput): Promise<Fam>;
  /** 방장만. null = 각자 자기 테마로 */
  setFamTheme(famId: string, theme: FamTheme | null): Promise<Fam>;
  previewFam(code: string): Promise<FamPreview | null>;
  joinFam(code: string): Promise<string>;
  regenerateFamCode(famId: string): Promise<Fam>;
  leaveFam(famId: string): Promise<void>;
  kickFamMember(famId: string, userId: string): Promise<void>;

  // 안전 설정
  getSafety(): Promise<SafetySettings>;
  saveSafety(patch: Partial<Omit<SafetySettings, "user_id">>): Promise<SafetySettings>;

  // 낙상 / SOS
  startFall(source: AlertSource, kind?: AlertKind): Promise<EmergencyAlert>;
  getMyAlert(alertId: string): Promise<EmergencyAlert | null>;
  cancelFall(alertId: string): Promise<EmergencyAlert>;
  sendFall(alertId: string, reason: "timeout" | "manual"): Promise<EmergencyAlert>;
  resolveFall(alertId: string): Promise<EmergencyAlert>;
  respondFall(alertId: string, response: Exclude<RecipientStatus, "delivered">): Promise<void>;
  getAlertDetail(alertId: string): Promise<AlertDetail | null>;
  getAlertRecipients(alertId: string): Promise<AlertRecipient[]>;
  listIncomingAlerts(): Promise<AlertDetail[]>;
  /** 내 낙상 + 내가 받은 알림 기록 (최신순) */
  listAlertHistory(limit?: number): Promise<AlertDetail[]>;
  /** 진행 중인 내 알림에 현재 위치 올리기 */
  updateAlertLocation(alertId: string, loc: GeoInput): Promise<EmergencyAlert>;
  getRecipientCount(): Promise<number>;

  // 명함 (04 내 명함 · 03 명함 수신)
  getMyCard(): Promise<Card>;
  /** 친구 번호로 다른 사람 명함 보기 (없으면 null) */
  getCard(friendCode: string): Promise<Card | null>;
  updateMyCard(input: CardInput): Promise<Card>;
  /** 포카 명함 꾸미기. photoId: null 이면 대표 사진 빼기. 내가 찍은 사진만 */
  setCardStyle(style: { photoId?: string | null; theme?: CardTheme }): Promise<void>;
  /** 친구들의 명함 (많이 맞댄 순) */
  listBinder(): Promise<BinderCard[]>;

  // 오늘의 영수증 (16)
  getReceipt(): Promise<ReceiptData>;

  // 기기(키링) (12 등록 · 13 연결)
  listDevices(): Promise<Device[]>;
  /** 새 키링 등록. 비밀키는 이때만 받을 수 있음 */
  registerDevice(name?: string): Promise<DeviceSecret>;
  resetDeviceSecret(deviceId: string): Promise<DeviceSecret>;
  renameDevice(deviceId: string, name: string): Promise<void>;
  removeDevice(deviceId: string): Promise<void>;

  /** emergency_alerts / alert_recipients 변경을 구독. 반환값으로 구독 해제 */
  subscribeAlerts(onChange: (alertId: string) => void): () => void;
}
