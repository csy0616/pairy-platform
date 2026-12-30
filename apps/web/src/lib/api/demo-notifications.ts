import { DEFAULT_NOTIFICATIONS } from "@pairy/shared";
import type { NotificationSettings, NotificationsApi } from "@/lib/types";

const KEY = "pairy-demo-notifications";
const load = (): NotificationSettings => {
  try {
    return { ...DEFAULT_NOTIFICATIONS, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<NotificationSettings>) };
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
};
export const demoNotifications: NotificationsApi = {
  getNotifications: async () => load(),
  async saveNotifications(patch) {
    const next = { ...load(), ...patch };
    localStorage.setItem(KEY, JSON.stringify(next));
    return next;
  },
  savePushToken: async () => {},
  removePushToken: async () => {},
};
