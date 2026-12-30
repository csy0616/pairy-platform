import * as Notifications from "expo-notifications";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { NATIVE_UA, type NativeEvent, type NativeReply } from "@pairy/shared";
import { disconnectBle } from "./ble";
import { handleMessage } from "./bridge";
import { setupChannels } from "./push";
import { isOurs, toAppUrl, WEB_URL } from "./url";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const web = useRef<WebView<object>>(null);
  const canGoBack = useRef(false);
  const page = useRef<string>("");
  const [start, setStart] = useState<string | null>(null); // 앱을 연 링크 · 알림이 정해진 뒤에 웹을 띄움
  const [failed, setFailed] = useState(false);

  const send = useCallback((m: NativeReply | NativeEvent) => {
    // JSON 을 한 번 더 문자열로 감싸서, 안의 값이 코드로 실행될 수 없게 함
    const text = JSON.stringify(JSON.stringify(m)).replace(/\u2028|\u2029/g, " ");
    web.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent("pairy-native",{detail:JSON.parse(${text})}));true;`);
  }, []);

  const go = useCallback((url: string | null) => {
    if (url) web.current?.injectJavaScript(`location.assign(${JSON.stringify(url)});true;`);
  }, []);

  useEffect(() => {
    setupChannels().catch(() => {});
    (async () => {
      const tapped = Notifications.getLastNotificationResponse()?.notification.request.content.data?.url;
      const link = await Linking.getInitialURL().catch(() => null);
      setStart(toAppUrl(tapped) ?? toAppUrl(link) ?? new URL("/home", WEB_URL).href);
    })();
    const subs = [
      Notifications.addNotificationResponseReceivedListener((r) => go(toAppUrl(r.notification.request.content.data?.url))),
      Linking.addEventListener("url", (e) => go(toAppUrl(e.url))),
      BackHandler.addEventListener("hardwareBackPress", () => {
        if (!canGoBack.current) return false;
        web.current?.goBack();
        return true;
      }),
    ];
    return () => {
      subs.forEach((s) => s.remove());
      void disconnectBle();
    };
  }, [go]);

  const retry = () => {
    setFailed(false);
    setStart(page.current || new URL("/home", WEB_URL).href);
  };

  if (failed) return <Offline onRetry={retry} />;
  if (!start) return <View style={s.fill} />;
  return (
    <View style={s.fill}>
      <StatusBar style="dark" />
      <WebView<object>
        ref={web}
        source={{ uri: start }}
        style={s.fill}
        applicationNameForUserAgent={`${NATIVE_UA}/${Platform.OS}`}
        originWhitelist={["http://*", "https://*"]}
        onShouldStartLoadWithRequest={(r) => {
          if (isOurs(r.url) || r.url === "about:blank") return true;
          if (Platform.OS === "ios" && !r.isTopFrame) return true;
          // 지도 · 인스타 · 전화(119) 는 앱 밖에서
          Linking.openURL(r.url).catch(() => {});
          return false;
        }}
        onOpenWindow={(e) => {
          const url = e.nativeEvent.targetUrl;
          if (isOurs(url)) go(url);
          else Linking.openURL(url).catch(() => {});
        }}
        onMessage={(e) => {
          // 우리 사이트가 보낸 부탁만 들어줌
          if (isOurs(e.nativeEvent.url)) void handleMessage(e.nativeEvent.data, send);
        }}
        onNavigationStateChange={(n) => {
          canGoBack.current = n.canGoBack;
          if (isOurs(n.url)) page.current = n.url;
        }}
        onLoadEnd={() => SplashScreen.hideAsync().catch(() => {})}
        onError={() => {
          SplashScreen.hideAsync().catch(() => {});
          setFailed(true);
        }}
        onContentProcessDidTerminate={() => web.current?.reload()}
        onRenderProcessGone={() => web.current?.reload()}
        sharedCookiesEnabled
        domStorageEnabled
        geolocationEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
        allowsBackForwardNavigationGestures
        contentInsetAdjustmentBehavior="never"
        setSupportMultipleWindows
      />
    </View>
  );
}

function Offline({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={[s.fill, s.center]}>
      <Text style={s.title}>인터넷이 끊겼어요</Text>
      <Text style={s.body}>지금은 낙상 알림을 보내거나 받을 수 없어요.{"\n"}위급하면 바로 119에 전화해 주세요.</Text>
      <Pressable accessibilityRole="button" onPress={onRetry} style={[s.button, { backgroundColor: "#1f1a22", marginTop: 20 }]}>
        <Text style={s.label}>다시 연결하기</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => Linking.openURL("tel:119")} style={[s.button, { backgroundColor: "#d93d52" }]}>
        <Text style={s.label}>119에 전화하기</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "#f8f5f8" },
  center: { alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: "700", color: "#1f1a22" },
  body: { fontSize: 16, lineHeight: 26, color: "#6b6170", textAlign: "center" },
  button: { width: "100%", maxWidth: 320, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  label: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
