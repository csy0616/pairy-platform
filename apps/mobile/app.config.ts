import type { ExpoConfig } from "expo/config";

// 배포된 웹 주소. 이 앱은 그 주소의 화면을 보여 주고, 푸시 · NFC · 블루투스만 직접 처리함
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? "http://localhost:3000";
const host = new URL(WEB_URL).hostname;
const isLocal = !WEB_URL.startsWith("https://");
const projectId = process.env.EAS_PROJECT_ID;

const config: ExpoConfig = {
  name: "Pairy",
  slug: "pairy",
  scheme: "pairy",
  version: "0.1.0",
  orientation: "portrait",
  platforms: ["ios", "android"],
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  ios: {
    bundleIdentifier: process.env.PAIRY_BUNDLE_ID ?? "app.pairy.mobile",
    supportsTablet: false,
    // SOS 를 집중 모드에서도 바로 보여 주려면 필요 (서버가 time-sensitive 로 보냄)
    entitlements: { "com.apple.developer.usernotifications.time-sensitive": true },
    associatedDomains: isLocal ? undefined : [`applinks:${host}`],
    infoPlist: {
      NSCameraUsageDescription: "친구와 네컷 · 증명사진을 찍을 때 카메라를 써요.",
      NSPhotoLibraryUsageDescription: "꾸미기와 스티커북에 붙일 사진을 고를 때 써요.",
      NSPhotoLibraryAddUsageDescription: "완성한 사진을 앨범에 저장할 때 써요.",
      NSLocationWhenInUseUsageDescription: "넘어졌을 때 그룹에 내 위치를 알려 줘요. 알림이 진행되는 동안에만 저장해요.",
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: process.env.PAIRY_BUNDLE_ID ?? "app.pairy.mobile",
    adaptiveIcon: { foregroundImage: "./assets/adaptive.png", backgroundColor: "#E0307F" },
    // FCM 설정 파일. 공개 저장소에 올리지 않고 EAS 환경 변수(파일)로 넣음
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
    permissions: ["CAMERA", "ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION", "VIBRATE"],
    // 웹뷰가 마이크를 요구하지 않으므로 뺌
    blockedPermissions: ["android.permission.RECORD_AUDIO"],
    intentFilters: isLocal
      ? undefined
      : [
          {
            action: "VIEW",
            autoVerify: true,
            // 명함 · 그룹 초대 주소만 앱으로. 나머지는 브라우저에서 그대로 열림
            data: ["/card/", "/f/", "/friends/add"].map((pathPrefix) => ({ scheme: "https", host, pathPrefix })),
            category: ["BROWSABLE", "DEFAULT"],
          },
        ],
  },
  plugins: [
    ["expo-splash-screen", { image: "./assets/splash.png", imageWidth: 160, backgroundColor: "#f8f5f8" }],
    ["expo-notifications", { icon: "./assets/notification.png", color: "#E0307F" }],
    ["react-native-ble-plx", { isBackgroundEnabled: false, neverForLocation: true, bluetoothAlwaysPermission: "내 페어리 키링과 연결할 때 블루투스를 써요." }],
    ["react-native-nfc-manager", { nfcPermission: "키링을 대서 명함을 주고받을 때 NFC를 써요.", includeNdefEntitlement: true }],
  ],
  extra: { webUrl: WEB_URL, eas: projectId ? { projectId } : undefined },
};

export default config;
