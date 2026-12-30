import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// 앱을 보고 있을 때도 배너로 보여 줌 (다른 화면에서 SOS 를 놓치지 않게)
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** 안드로이드 알림 종류. 이름(sos/default)은 서버 ExpoNotifier 의 channelId 와 같아야 함 */
export async function setupChannels() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("sos", {
    name: "낙상 · SOS",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 400, 150, 400, 150, 400],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationChannelAsync("default", { name: "일반 알림", importance: Notifications.AndroidImportance.DEFAULT });
}

type Push = { state: "on" | "off" | "denied" | "unsupported"; token: string | null };

async function token(): Promise<string> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId) throw new Error("PUSH_NOT_CONFIGURED");
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

export async function pushState(): Promise<Push> {
  if (!Device.isDevice) return { state: "unsupported", token: null };
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return { state: "on", token: await token() };
  return { state: p.canAskAgain ? "off" : "denied", token: null };
}

export async function enablePush(): Promise<Push> {
  if (!Device.isDevice) return { state: "unsupported", token: null };
  await setupChannels(); // 안드로이드 13+ 는 채널이 있어야 권한 창이 뜸
  await Notifications.requestPermissionsAsync();
  return pushState();
}
