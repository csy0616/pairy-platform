# Pairy 모바일 앱 (예정)

아직 코드는 없습니다. 웹으로 시연한 뒤 이 폴더에 **React Native(Expo)** 앱을 만듭니다.

## 왜 앱이 필요한가

| 기능 | 웹의 한계 | 앱에서 |
|---|---|---|
| 키링 연결 | 키링 와이파이에 직접 붙거나 핫스팟 필요 | BLE로 바로 연결 |
| SOS 알림 | 웹 푸시는 iPhone에서 홈 화면 설치 후에만, 놓치기 쉬움 | Expo 푸시(APNs · FCM)로 확실하게 |
| NFC | Web NFC는 Android Chrome만 | iPhone(Core NFC)도 가능 |
| 백그라운드 | 화면이 꺼지면 멈춤 | 백그라운드에서도 알림 수신 |

## 시작할 때

```bash
# 저장소 루트에서
npx create-expo-app@latest apps/mobile --template default
npm install -w @pairy/mobile @pairy/shared @supabase/supabase-js
```

- `apps/mobile/package.json`의 `name`을 `@pairy/mobile`로 바꾸기
- 데이터는 웹과 같은 `PairyApi` 인터페이스(`packages/shared/src/api.ts`)로 구현
  → 웹의 `apps/web/src/lib/api/supabase.ts`를 거의 그대로 옮길 수 있어요
- 로그인하면 Expo 푸시 토큰을 `push_tokens` 테이블에 저장 (`platform = 'expo'`)
  → 서버(pairy-platform-server 저장소)가 SOS 때 이 토큰으로 보냄 (`ExpoNotifier` 추가 필요)
