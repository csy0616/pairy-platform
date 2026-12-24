# 전체 구조

## 한눈에

```
                         ┌──────────────── Supabase ────────────────┐
 키링 (ESP32-C3) ──https──▶ device_* 함수 ─▶ Postgres (RLS)          │
                         │                   │  ▲                    │
 웹 (apps/web, Next.js) ──▶ RPC · 실시간 구독 ─┘  │                    │
 앱 (apps/mobile, Expo) ──▶ (웹 화면을 그대로)    │                    │
                         └──────────────────────┼───────────────────┘
                                                │ service_role
                                   서버 (pairy-platform-server, Express)
                                   ├─ 15초마다 flush_expired_countdowns()
                                   ├─ 3초마다 SOS 푸시 발송 → 웹 푸시 · Expo 푸시
                                   └─ 15초마다 push_outbox (친구 · 스티커북 등) 발송
```

## 폴더와 역할

| 폴더 | 기술 | 하는 일 |
|---|---|---|
| `apps/web` | Next.js 16 · React 19 · TypeScript · Tailwind 4 | 사용자 화면 전부. Supabase를 직접 부름 (로그인 · RPC · 실시간) |
| 서버 (별도 저장소 [pairy-platform-server](https://github.com/csy0616/pairy-platform-server)) | Node.js · Express 5 · TypeScript | 브라우저가 할 수 없는 일: 꺼진 앱 대신 SOS 자동 전송, 푸시 발송, (나중에) 비밀 키가 필요한 API |
| `apps/mobile` | React Native (Expo) | 배포된 웹을 보여 주고 푸시 · NFC · 블루투스 · 공유만 직접 처리 (`packages/shared/src/native.ts` 로 대화) |
| `packages/shared` | TypeScript | DB와 맞춘 타입, `PairyApi` 인터페이스, 상태 전이 규칙. 웹 · 앱이 같이 씀 (서버는 `src/types.ts`에 같은 값을 복사해 둠) |
| `supabase/migrations` | PostgreSQL | 테이블, RLS 정책, RPC 함수. **데이터 규칙의 최종 판단은 DB** |

## 왜 이렇게 나눴나

- **DB 함수가 규칙을 지킨다.** 낙상 상태 변경, 친구 · 그룹 가입은 모두 RPC로만 가능하고 테이블 직접 쓰기는 막혀 있습니다. 웹 · 앱 · 키링 어디서 불러도 같은 규칙이 적용돼요.
- **서버는 "아무도 화면을 안 보고 있을 때" 일을 한다.** 넘어진 사람 폰이 꺼져도 SOS가 나가야 하므로, 서버가 주기적으로 만료된 카운트다운을 전송하고 받는 사람에게 푸시를 보냅니다. pg_cron이 켜져 있으면 둘이 같이 돌아도 DB 함수가 멱등이라 한 번만 전송돼요.
- **service_role 키는 서버에만.** RLS를 무시하는 키라 웹 · 앱 · 키링에는 절대 넣지 않습니다. 서버 전용 함수(`pending_push_deliveries`, `mark_push_delivered`)는 service_role만 실행할 수 있어요.
- **화면은 한 벌만.** 앱은 웹 화면을 그대로 쓰므로, 웹을 고쳐 배포하면 앱에도 바로 반영됩니다.

## SOS 흐름

1. 키링이 낙상 감지 → `device_fall('detected')` → `emergency_alerts.status = countdown`
2. 폰(웹/앱)에 카운트다운 표시. 취소하면 `cancelled`
3. 시간 초과 · 즉시 요청 → `sent`, 받는 사람이 `alert_recipients`에 기록됨
   - 폰과 키링이 모두 꺼져 있으면 서버(또는 pg_cron)가 대기시간 + 30초 뒤 `sent`로 바꿈 (`auto_sent = true`)
4. 서버가 `pushed_at`이 비어 있는 받는 사람에게 푸시 → 보낸 뒤에만 `pushed_at` 기록 (서버가 죽어도 다시 보냄)
5. 받는 사람이 확인 · 전화 · 가는 중으로 응답 → 넘어진 사람이 "괜찮아요"로 `resolved`

## 로컬 실행

```bash
npm install                 # 루트에서 한 번
npm run dev                 # 웹  http://localhost:3000 (Supabase 값이 없으면 데모 모드)
npm test                    # 공용 규칙 테스트
npm run typecheck           # 전체 타입 검사
```

## 배포

| 대상 | 어디 | 설정 |
|---|---|---|
| 웹 | Vercel | Root Directory `apps/web`, 환경 변수 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| 서버 | Render · Fly.io · Railway 등 Docker 지원 서비스 | 서버 저장소에서 `docker build .`, 환경 변수 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| DB | Supabase | `supabase/migrations/`의 SQL을 파일 이름 순서대로 실행 |
