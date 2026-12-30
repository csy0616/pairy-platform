/** 낙상 · SOS 는 끌 수 없어서 여기에 없음 */
export type NotificationSettings = {
  friend: boolean;
  fam: boolean;
  book: boolean;
  goal: boolean;
  receipt: boolean;
  /** 밤 11시~아침 8시에는 모아 두기 (SOS 는 그대로) */
  quiet: boolean;
};
export const DEFAULT_NOTIFICATIONS: NotificationSettings = { friend: true, fam: true, book: true, goal: false, receipt: true, quiet: true };
export type PushPlatform = "web" | "expo";

export interface NotificationsApi {
  getNotifications(): Promise<NotificationSettings>;
  saveNotifications(patch: Partial<NotificationSettings>): Promise<NotificationSettings>;
  savePushToken(token: string, platform: PushPlatform): Promise<void>;
  removePushToken(token: string): Promise<void>;
}
