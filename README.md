# Pairy Platform (페어리 플랫폼)

ESP32-C3 피지컬 AI 키링 **페어리**의 웹앱입니다.
걸음 수, 낙상 감지와 SOS, 친구 맺기, 팸(보호자 그룹), 키링 카드와 영수증을 한 곳에서 다룹니다.

- 웹: Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 (`apps/web/`)
- 서버: Node.js · Express 5 · TypeScript → 별도 저장소 [pairy-platform-server](https://github.com/csy0616/pairy-platform-server): SOS 자동 전송 · 푸시 발송
- 공용: 타입 · API 인터페이스 · 상태 규칙 (`packages/shared/`)
- DB: Supabase (Postgres · Auth · Realtime · RLS) (`supabase/migrations/`)
- 앱: React Native(Expo) iOS · Android (`apps/mobile/`)

전체 구조와 SOS 흐름은 [docs/architecture.md](docs/architecture.md)를 보세요.
- 키링 펌웨어와 배선 문서: [pairy-2026-team/Pairy-2026](https://github.com/pairy-2026-team/Pairy-2026)

## 기능별 구성

| 기능 | 브랜치 | 화면(경로) |
|---|---|---|
| 기반 (레이아웃, 공통 컴포넌트, API, DB) | `main` 첫 커밋 | `/` |
| 로그인 · 회원가입 · 시작하기 | `feat/auth` | `/login`, `/signup`, `/start` |
| 홈 · 걸음 수 | `feat/home` | `/home`, `/steps` |
| 친구 | `feat/friends` | `/friends`, `/friends/add` |
| 팸 (만들기 · 상세 · 공유 · 참여) | `feat/fam` | `/fam`, `/fam/new`, `/fam/[id]`, `/fam/join` |
| 낙상 감지 · SOS | `feat/fall-sos` | `/fall`, `/fall/[id]/sent` |
| 긴급 알림 | `feat/alerts` | `/alerts`, `/alerts/[id]` |
| 위험 감지 설정 | `feat/safety-settings` | `/settings/safety` |
| 키링 카드 · 영수증 | `feat/card-receipt` | `/card`, `/card/edit`, `/card/[code]`, `/receipt` |
| 키링 기기 연결 (NFC · 시리얼 모니터) | `feat/device` | `/device`, `/nfc`, `/monitor` |
| 마이페이지 | `feat/my` | `/my` |
| 팸 설정 | `feat/fam-settings` | `/fam/[id]` |
| 키링 이름 바꾸기 | `feat/device-rename` | `/device` |
| 테마 꾸미기 | `feat/theme` | `/settings/theme` |
| 설정 · 계정 · 비밀번호 | `feat/settings` | `/my`, `/settings/account`, `/auth/reset` |
| 같이 찍기 · 앨범 | `feat/booth` | `/booth`, `/photo/[id]`, `/photos` |
| 증명사진 | `feat/id-photo` | `/booth/id` |
| 포카 · 학생증 카드 · 바인더 | `feat/pocha` | `/booth/pocha`, `/binder` |
| 팸 스티커북 | `feat/fam-book` | `/fam/[id]/book` |
| 영수증 꾸미기 | `feat/receipt-deco` | `/receipt/deco` |
| 신고 · 차단 · 계정 삭제 · 약관 | `feat/trust-safety` | `/settings/blocks`, `/terms`, `/privacy` |
| 홈 화면 설치 · 푸시 · 알림 설정 | `feat/pwa-push` | `/settings/notifications` |
| iOS · Android 앱 | `feat/mobile-app` | `apps/mobile` |
| 직접 만든 스티커 · 배경 · 카드 | `feat/my-assets` | `public/stickers`, `public/backgrounds`, `public/cards` |
| 증명사진 사진관 | `feat/id-studio` | `/booth/id` |
| 프리쿠라 꾸미기 | `feat/purikura` | `/booth/[id]/edit` |
| 촬영 · 발급 연출 | `feat/issue-fx` | `/booth`, `/receipt`, `/booth/pocha/id-card`, `/nfc` |
| 6공 바인더 | `feat/binder-book` | `/binder` |
| 피드 · 프로필 · 포트폴리오 | `feat/social` | `/feed`, `/u/[code]`, `/post/new` |
| 디카 촬영 화면 · 금속 출구 | `feat/digicam` | `/booth`, `/booth/id` |
| 월별 다이어리 | `feat/diary` | `/binder/diary` |
| 다이어리 사진 틀 · 레이아웃 | `feat/diary-frames` | `/binder/diary` |
| 스티커 71종 추가 · 테마 서랍 | `feat/sticker-themes` | 꾸미기 화면 전체 |
| 학교 학생증 4종 원본 복원 | `feat/school-card` | `/booth/pocha/id-card` |
| 포카 · 학생증 바로가기 | `feat/pocha-shortcut` | `/home`, `/binder` |
| 사진에 이름 자동으로 안 넣기 | `feat/no-auto-name` | `/booth`, `/booth/pocha` |
| 하루 한 장 다이어리 · 스티커북 갤러리 | `feat/diary-journal` | `/binder/diary`, `/fam/[id]/book` |

기능 브랜치는 하나씩 `main`에 병합되어 있어서, `git log --graph`로 기능별 이력을 볼 수 있습니다.

## 폴더 구조

```
apps/
  web/               Next.js 웹 (화면 · Supabase 직접 호출)
    src/app/           화면 (기능별 폴더)
    src/components/    공통 UI (하단 탭, 팸 카드, 알림 리스너 등)
    src/lib/api/       데이터 접근 (supabase.ts = 실서버, demo.ts = 가짜 데이터)
  mobile/            iOS · Android 앱 (웹을 보여 주고 푸시 · NFC · 블루투스를 맡음)
packages/
  shared/            웹 · 앱 공용 타입, PairyApi 인터페이스, 상태 전이 규칙
supabase/migrations/ DB 테이블 · 정책 · 함수 SQL (파일 이름 순서대로 실행)
docs/                구조, 키링 ↔ 서버 연동, 배선 문서
```

서버는 별도 저장소 [pairy-platform-server](https://github.com/csy0616/pairy-platform-server)에서 관리합니다. DB 구조(`supabase/migrations`)의 기준은 이 저장소예요.

npm workspaces 모노레포라서 **`npm install`은 저장소 루트에서 한 번만** 합니다.

## 실행하기

```bash
npm install
cp apps/web/.env.example apps/web/.env.local         # Supabase 값을 채우거나, 비워 두면 데모 모드
npm run dev           # 웹   http://localhost:3000
```

Supabase 값이 비어 있거나 `NEXT_PUBLIC_DEMO=1`이면 가짜 데이터로 모든 화면을 볼 수 있습니다.

| 명령 | 하는 일 |
|---|---|
| `npm test` | 공용 규칙 테스트 (vitest) |
| `npm run typecheck` | 웹 · 공용 전체 타입 검사 |
| `npm run lint` | 웹 ESLint |
| `npm run build` | 웹 빌드 |

푸시 · PR마다 GitHub Actions(`ci.yml`)가 위 명령을 자동으로 돌립니다.

## 배포

**웹 (Vercel)**
1. Vercel에서 이 저장소를 가져오고 **Root Directory**를 `apps/web`으로 지정
2. 환경 변수 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` 입력
3. 웹 푸시를 쓰려면 `NEXT_PUBLIC_VAPID_PUBLIC_KEY` 입력 (만드는 법은 서버 저장소 README)
4. Supabase › Authentication › URL Configuration의 Redirect URLs에 `https://배포주소/auth/reset` 추가 (비밀번호 재설정)
5. Supabase 프로젝트에 `supabase/migrations/`의 SQL을 파일 이름 순서대로 실행

**서버**: [pairy-platform-server](https://github.com/csy0616/pairy-platform-server) 저장소의 README를 보세요.

**앱**: [apps/mobile/README.md](apps/mobile/README.md)를 보세요.

## 작업 규칙

- 새 기능: `main`에서 `feat/기능이름` 브랜치 → 커밋 → PR → `main`
- 커밋 메시지: `feat(기능): 내용`, `fix(기능): 내용`

## 🔐 API 키 보안 (꼭 읽기)

- 진짜 키는 `apps/web/.env.local`에만 넣습니다 (서버 키는 서버 저장소의 `.env`). `.env*` 파일은 `.gitignore`로 막혀 있어 커밋되지 않습니다 (`.env.example`만 예외).
- **`NEXT_PUBLIC_`이 붙은 값은 브라우저에 그대로 공개됩니다.** Supabase URL과 anon(publishable) 키만 여기에 둡니다.
- **AI API 키(OpenAI·Anthropic·Gemini 등)와 Supabase `service_role` 키에는 절대 `NEXT_PUBLIC_`을 붙이지 않습니다.** 서버 코드(서버 저장소, Route Handler, Server Action)에서만 `process.env.OPENAI_API_KEY`처럼 읽습니다.
- 배포할 때는 키를 코드가 아니라 Vercel의 Environment Variables에 넣습니다.
- 푸시할 때마다 `.github/workflows/secret-scan.yml`(gitleaks)이 키가 섞였는지 검사합니다.
- 키가 한 번이라도 커밋됐다면, 커밋을 지워도 이미 털린 것으로 보고 **해당 서비스에서 키를 즉시 폐기(rotate)** 하세요.
