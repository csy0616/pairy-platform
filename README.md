# Pairy Platform (페어리 플랫폼)

ESP32-C3 피지컬 AI 키링 **페어리**의 웹앱입니다.
걸음 수, 낙상 감지와 SOS, 친구 맺기, 팸(보호자 그룹), 키링 카드와 영수증을 한 곳에서 다룹니다.

- 프론트엔드: Next.js 16 · React 19 · Tailwind CSS 4 (`web/`)
- 백엔드: Supabase (Postgres · Auth · Realtime) (`supabase/migrations/`)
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

기능 브랜치는 하나씩 `main`에 병합되어 있어서, `git log --graph`로 기능별 이력을 볼 수 있습니다.

## 폴더 구조

```
web/
  src/app/          화면 (기능별 폴더)
  src/components/   공통 UI (하단 탭, 팸 카드, 알림 리스너 등)
  src/lib/api/      데이터 접근 (supabase.ts = 실서버, demo.ts = 가짜 데이터)
  src/lib/          훅, 포맷, 위치, 기기(시리얼) 유틸
supabase/migrations/  DB 테이블 · 정책 SQL
docs/                 키링 ↔ 서버 연동, 배선 문서
```

## 실행하기

```bash
cd web
npm install
cp .env.example .env.local   # Supabase 값을 채우거나, 비워 두면 데모 모드
npm run dev                  # http://localhost:3000
```

Supabase 값이 비어 있거나 `NEXT_PUBLIC_DEMO=1`이면 가짜 데이터로 모든 화면을 볼 수 있습니다.

## 배포 (Vercel)

1. Vercel에서 이 저장소를 가져오고 **Root Directory**를 `web`으로 지정
2. 환경 변수 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` 입력
3. Supabase 프로젝트에 `supabase/migrations/`의 SQL을 순서대로 실행

## 작업 규칙

- 새 기능: `main`에서 `feat/기능이름` 브랜치 → 커밋 → PR → `main`
- 커밋 메시지: `feat(기능): 내용`, `fix(기능): 내용`

## 🔐 API 키 보안 (꼭 읽기)

- 진짜 키는 `web/.env.local`에만 넣습니다. `.env*` 파일은 `.gitignore`로 막혀 있어 커밋되지 않습니다 (`.env.example`만 예외).
- **`NEXT_PUBLIC_`이 붙은 값은 브라우저에 그대로 공개됩니다.** Supabase URL과 anon(publishable) 키만 여기에 둡니다.
- **AI API 키(OpenAI·Anthropic·Gemini 등)와 Supabase `service_role` 키에는 절대 `NEXT_PUBLIC_`을 붙이지 않습니다.** 서버 코드(Route Handler, Server Action)에서만 `process.env.OPENAI_API_KEY`처럼 읽습니다.
- 배포할 때는 키를 코드가 아니라 Vercel의 Environment Variables에 넣습니다.
- 푸시할 때마다 `.github/workflows/secret-scan.yml`(gitleaks)이 키가 섞였는지 검사합니다.
- 키가 한 번이라도 커밋됐다면, 커밋을 지워도 이미 털린 것으로 보고 **해당 서비스에서 키를 즉시 폐기(rotate)** 하세요.
