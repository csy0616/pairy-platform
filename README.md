# Pairy (페어리)

가방에 다는 키링 하나로 걸음을 기록하고, 넘어지면 도움을 요청하고, 친구와 만난 순간을 남기는 피지컬 AI 키링 서비스입니다.
ESP32-C3 키링과 웹 · iOS · Android 앱이 함께 동작하며, 낙상 감지와 SOS, 친구 · 그룹, 스티커사진과 다이어리를 제공합니다.

## 실행 환경 설정 안내

별도의 설정 없이 바로 실행할 수 있습니다. Supabase 값이 비어 있으면 가짜 데이터로 동작하는 **데모 모드**로 켜지고, 화면 위에 `DEMO`가 표시됩니다.

실제 서버에 연결하려면 `apps/web/.env.example`을 `apps/web/.env.local`로 복사한 뒤 아래 값을 채웁니다.

| 이름 | 값 | 필요한 경우 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 주소 | 실서버 연결 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon(publishable) 키 | 실서버 연결 |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | 웹 푸시 공개 키 | 웹 푸시 |
| `NEXT_PUBLIC_DEMO` | `1`이면 항상 데모 모드 | 시연 · 화면 확인 |
| `WEATHER_CONTACT` | 문의 이메일 | 날씨 기능 (출시 전 필수) |

새 Supabase 프로젝트라면 `supabase/migrations/`의 SQL을 파일 이름 순서대로 실행합니다.

> ❗ `NEXT_PUBLIC_`이 붙은 값은 브라우저에 그대로 공개됩니다. `service_role` 키와 AI API 키에는 절대 붙이지 말고, `.env.local`은 커밋하지 마세요. 키가 한 번이라도 커밋됐다면 해당 서비스에서 바로 폐기합니다.

## 실행 방법

### 웹

Node.js 20.9 이상이 필요합니다. 설치는 저장소 루트에서 한 번만 합니다.

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다. 모바일 화면 기준이라 휴대폰이나 브라우저의 모바일 보기로 보는 것을 권장합니다.

| 명령 | 하는 일 |
|---|---|
| `npm test` | 테스트 (Vitest) |
| `npm run typecheck` | 전체 타입 검사 |
| `npm run lint` | ESLint |
| `npm run build` | 빌드 |

### 앱 (iOS · Android)

NFC와 블루투스를 쓰기 때문에 Expo Go로는 실행할 수 없습니다. 개발용 앱을 빌드해 휴대폰에 설치합니다. 자세한 순서는 [apps/mobile/README.md](apps/mobile/README.md)를 참고하세요.

### 키링

1. [Pairy-2026](https://github.com/pairy-2026-team/Pairy-2026) 저장소의 `firmware/pariy_keyring`을 Arduino IDE로 엽니다.
2. 웹의 **마이페이지 › 내 키링**에서 새 키링을 등록하고 기기 ID와 비밀키를 복사합니다. 비밀키는 한 번만 보입니다.
3. `secrets.example.h`를 `secrets.h`로 복사하고 핫스팟(2.4GHz), Supabase, 기기 값을 채웁니다.
4. **Tools › Partition Scheme**을 `Huge APP (3MB No OTA/1MB SPIFFS)`로 바꾸고 업로드합니다.
5. 웹에서 키링이 **연결됨**으로 바뀌면 끝입니다. 켤 때는 자석을 떼어 두세요.

`secrets.h`가 없으면 오프라인 모드로 동작합니다. 휴대폰을 키링 와이파이 `Pariy-Keyring`에 연결하고 `192.168.4.1`을 열면 상태를 볼 수 있습니다. 배선은 [docs/wiring.md](docs/wiring.md), 서버 연동은 [docs/keyring-server.md](docs/keyring-server.md)를 참고하세요.

## 개발 환경

| 항목 | 버전 |
|---|---|
| Language | TypeScript 5, Arduino C++ |
| Node.js | 20.9 이상 |
| Next.js / React | 16.4.6 / 19.3.0 |
| Tailwind CSS | 4.3.3 |
| Expo / React Native | 58 / 0.88.2 |
| 키링 보드 | ESP32-C3 SuperMini |
| 센서 | MPU-6050 (가속도), KY-024 (홀 센서), NFC 스티커 |

## 주요 기능

### 🏠 홈 · 걸음

키링이 센 걸음을 실시간으로 보여 줍니다.

- 화면에 매달린 키링의 액정에 오늘 걸음 수가 나오고, 하루 목표(1,000~50,000보) 달성률을 함께 보여 줍니다.
- 걸음 화면에서 최근 7일 기록을 확인하고 목표를 바꿀 수 있습니다.
- 키링 디자인은 오로라 하트, 오로라 구슬, 변신 콤팩트, 젤리 구름, 크롬 달빛, 요정 향수병 중에서 고릅니다.
- **페어리 키우기**: 할 일 · 일정 · 목표를 해내면 별사탕을 받고, 먹이면 페어리가 자랍니다. 날씨와 기념일에 따라 페어리와 방의 모습도 달라집니다.

### 🚨 낙상 감지 · SOS

넘어진 것을 키링이 감지해 그룹과 친구에게 알립니다.

- 떨어짐 → 충격 → 2초간 움직임 없음이 이어지면 낙상으로 판단하고 카운트다운을 시작합니다.
- 대기 시간(5~60초) 안에 키링 버튼이나 휴대폰에서 취소하지 않으면 SOS를 보냅니다. 바로 도움을 요청할 수도 있습니다.
- 받는 사람은 위치를 확인하고 확인 · 전화 중 · 가는 중으로 응답합니다. 119 전화 버튼도 있습니다.
- 휴대폰과 키링이 모두 꺼져도 대기 시간 + 30초 뒤 서버가 대신 전송합니다.
- 감지 켜기/끄기, 민감도 3단계, 대기 시간, 알림 받을 사람을 설정할 수 있습니다.
- 위치는 알림이 진행되는 동안에만 저장합니다.

> 이 기능은 도움 요청을 돕는 보조 수단이며, 모든 낙상을 감지하지는 못합니다. 위급할 때는 119에 직접 신고하세요.

### 👥 친구 · 그룹

- 키링 맞대기, NFC, QR, 링크, 친구 번호, 이름 검색으로 친구를 맺습니다.
- 키링을 맞대거나 NFC로 만나면 바로 친구가 되고, 번호와 검색은 상대가 수락해야 합니다.
- 두 키링을 8초 안에 맞대면 서로 연결되고, 다시 만날 때마다 맞대기 횟수가 쌓입니다.
- 그룹은 초대 코드 · QR · 링크로 참여하며(2~30명), 함께 걸은 걸음과 지금 위험한 멤버를 보여 줍니다.
- 그룹 스티커북을 멤버들이 하루 한 페이지씩 같이 꾸밉니다.
- 피드에 글과 사진(최대 10장)을 올립니다. 공개 범위는 친구만이 기본입니다.

### 💌 명함

- 이름, 소속, 소개, 태그, 링크를 담은 명함을 만들어 QR · 링크 · NFC로 나눕니다.
- 받은 명함은 봉투를 여는 장면과 함께 열리고 바인더에 모입니다.
- 용도를 명함과 포트폴리오로 바꾸면 깔끔한 포트폴리오로 보이고 PDF로 저장할 수 있습니다.

### 📸 카메라

- **스티커사진**: 여러 컷 배치와 프레임을 골라 찍고 스티커 · 펜 · 글씨 · 필터로 꾸밉니다.
- **증명사진**: 얼굴 가이드에 맞춰 찍고 배경을 바꿔 인화지 양식으로 저장합니다.
- **포카 · 학생증**: 포토카드와 꾸미기용 학생증 카드를 만듭니다.
- 피부 · 눈 · 윤곽 보정과 메이크업을 단계별로 조절합니다. 얼굴 보정은 휴대폰 안에서만 처리합니다.

### 📔 앨범 · 기록

- **다이어리**: 하루 한 장씩 사진, 글, 스티커, BGM으로 꾸밉니다. 나만 볼 수 있고 자동으로 저장됩니다.
- **바인더**: 명함, 포카, 스티커사진, 영수증을 한곳에 끼워 모읍니다.
- **오늘의 영수증**: 걸음과 오늘의 목표 달성률을 영수증이나 티켓으로 뽑아 이미지로 공유합니다.

### ⚙️ 마이페이지

- **내 키링**: 등록, 연결 상태, 이름 바꾸기, 비밀키 다시 받기, 삭제
- **꾸미기**: 테마 5종(깔끔 · 드림 · 페어리 · 갸루 · 모노), 배경, 글씨체, 효과음, 페어리와 기념일
- **알림**: 종류별 ON/OFF. 낙상 · SOS 알림은 안전을 위해 끌 수 없습니다.
- **계정과 개인정보**: 비밀번호 변경, 차단 관리, 계정 삭제

### 지원 환경

| 기능 | 웹 | 앱 |
|---|---|---|
| NFC 읽기 · 쓰기 | Android Chrome | iPhone · Android |
| 키링 블루투스 | Chrome · Edge | iPhone · Android |
| 푸시 알림 | iPhone은 홈 화면에 추가해야 가능 | iPhone · Android |

웹에서 NFC를 쓸 수 없는 기기는 QR과 링크로 대신합니다. 안전 구역과 장시간 무움직임 알림은 준비 중입니다.

## 기술 스택

- **Web**: Next.js (App Router), React, TypeScript, Tailwind CSS
- **App**: React Native (Expo), WebView
- **Server**: Node.js, Express 5 ([pairy-platform-server](https://github.com/csy0616/pairy-platform-server))
- **DB · Auth · Realtime**: Supabase (PostgreSQL, RLS, RPC)
- **Firmware**: Arduino C++, Wi-Fi, BLE
- **얼굴 인식**: MediaPipe Tasks Vision
- **Test · CI**: Vitest, ESLint, GitHub Actions, gitleaks
- **Deploy**: Vercel (웹), Docker (서버)

```
apps/web/             웹 화면
apps/mobile/          iOS · Android 앱 (웹 화면 + 푸시 · NFC · 블루투스)
packages/shared/      공용 타입, API 인터페이스, 상태 규칙
supabase/migrations/  DB 테이블 · 정책 · 함수
docs/                 구조, 키링 연동, 배선, 디자인 문서
```

키링은 비밀키로 인증하는 전용 함수만 호출하고, 웹과 앱은 Supabase에 직접 연결합니다. 전체 구조는 [docs/architecture.md](docs/architecture.md)를 참고하세요.

## 배포

1. Supabase에 `supabase/migrations/`의 SQL을 파일 이름 순서대로 실행합니다.
2. Vercel에서 저장소를 가져와 **Root Directory**를 `apps/web`으로 지정하고 환경 변수를 넣습니다.
3. Supabase › Authentication › URL Configuration의 Redirect URLs에 `https://배포주소/auth/reset`을 추가합니다.
4. SOS 자동 전송과 푸시를 위해 [서버](https://github.com/csy0616/pairy-platform-server)를 실행합니다.

## 팀 내 컨벤션

### 1. 이슈 생성

```
[Type] 작업 내용
ex) [Feat] 회원가입 화면 구현
```

### 2. 브랜치 생성

```
Type/#IssueNumber-작업 내용
ex) Feat/#1-setting
```

터미널에서는 큰따옴표로 감쌉니다: `git switch -c "Feat/#1-setting"`

### 3. 커밋 메시지

```
Type/#IssueNumber 작업 내용
ex) Feat/#1 로그인 화면 구현
```

### 4. PR 생성

```
[Type/#IssueNumber] 작업 내용
ex) [Feat/#1] 회원가입 및 로그인 화면 구현
```

### 5. Merge

```
Merge #IssueNumber -> develop
ex) Merge #1 -> develop
```

❗main 브랜치가 아닌 develop 브랜치로 merge 바랍니다❗

### Type

- [Feat] : 기능 구현
- [Fix] : 버그 수정
- [Mod] : 코드 및 파일 변경
- [Add] : 파일 추가
- [Delete] : 코드 및 파일 삭제
- [Refactor] : 코드 리팩토링
- [Docs] : 리드미 등의 문서 변경
- [Chore] : 환경 설정 등 기타 작업

## 라이선스

[MIT License](LICENSE)
