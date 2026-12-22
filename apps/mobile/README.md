# Pairy 모바일 앱 (iOS · Android)

배포된 웹(`apps/web`)을 앱 안에서 보여 주고, 브라우저가 못 하는 일만 앱이 직접 합니다.
화면은 웹 한 벌만 고치면 앱에도 바로 반영됩니다.

| 기능 | 브라우저 | 앱 |
|---|---|---|
| SOS 푸시 | iPhone은 홈 화면에 추가해야 됨 | APNs · FCM (Expo 푸시), 전용 알림 채널 |
| NFC 읽기 · 쓰기 | Android Chrome만 | iPhone · Android |
| 키링 블루투스 | Chrome · Edge만 | iPhone · Android |
| 사진 저장 · 공유 | 공유창 | 공유창 |

웹과 앱이 주고받는 말은 `packages/shared/src/native.ts` 한 곳에 있습니다.

## 개발

Expo Go에서는 안 됩니다 (NFC · 블루투스 때문). 개발용 앱을 한 번 만들어 폰에 설치해야 합니다.

```powershell
cd apps/mobile
copy .env.example .env.local     # EXPO_PUBLIC_WEB_URL 채우기
npx eas-cli login
npx eas-cli init                 # 나온 프로젝트 ID를 .env.local 의 EAS_PROJECT_ID 에
npx eas-cli build --profile development --platform android
npm start
```

카메라 · NFC · 블루투스는 https 주소에서만 되므로 `EXPO_PUBLIC_WEB_URL`은 배포된 주소를 쓰는 것이 편합니다.

## 푸시 준비

- Android: Firebase 프로젝트를 만들고 `google-services.json`을 EAS 환경 변수 `GOOGLE_SERVICES_JSON`(파일)로 등록, FCM V1 키는 `npx eas-cli credentials`에서 등록
- iOS: 첫 `eas build` 때 물어보는 푸시 키 만들기에 동의 (Apple Developer Program 가입 필요)
- 서버 저장소: `NOTIFIER=push`

## 출시

```powershell
npx eas-cli env:create --environment production   # EXPO_PUBLIC_WEB_URL, EAS_PROJECT_ID, PAIRY_BUNDLE_ID
npx eas-cli build --profile production --platform all
npx eas-cli submit --platform all
```

출시 뒤 웹 배포 환경 변수에 `ANDROID_PACKAGE`, `ANDROID_CERT_SHA256`(Play Console › 앱 서명), `IOS_APP_ID`(`팀ID.번들ID`)를 넣으면
명함 · 초대 링크와 키링 NFC가 브라우저 대신 앱을 엽니다.

**심사 전에 할 것**
- 약관 · 개인정보처리방침의 `[운영자 이름]` `[문의 이메일]` `[시행일]` 채우기 (`apps/web/src/lib/legal.ts`)
- 심사용 계정과, 키링 없이 볼 수 있는 화면 안내 적기
- iOS 심사 지침 4.2(최소 기능)는 웹사이트를 그대로 담은 앱을 거절할 수 있음. NFC · 키링 블루투스 · SOS 푸시가 앱에서만 되는 기능임을 심사 메모에 영상과 함께 설명
