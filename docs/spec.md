# Pairy 기능 명세 v1 (전체)

> 페어리 웹 · 서버 · 키링의 모든 기능을 한 문서에 정리했습니다.
> 기준: 실제 구현(웹 `pairy-platform`, 서버 `pairy-platform-server`, `supabase/migrations`)과 키링 펌웨어.

## 1. 서비스 한 줄 소개

ESP32-C3 키링 **페어리**를 들고 다니면 걸음 수가 쌓이고, 넘어지면 팸(보호자)에게 SOS가 가고, 친구 키링과 맞대면 명함을 주고받아 친구가 되는 서비스입니다.

**핵심 기능 5가지**
1. **안전:** 낙상 감지 → 대기 시간 안에 취소 없으면 팸 · 친구에게 SOS, 위치와 응답 상태 공유
2. **연결:** 키링 맞대기 · NFC · QR · 링크로 명함 교환과 친구 맺기
3. **팸:** 보호자 · 친구 그룹. 오늘 함께 걸음, 지금 위험한 멤버 확인
4. **기록:** 걸음 수, 하루 목표, 오늘의 영수증
5. **기기:** 키링 등록 · 연결 상태 · 시리얼 모니터

## 2. 시스템 구성

| 구성 | 기술 | 역할 |
|---|---|---|
| 키링 | Arduino C++ (ESP32-C3 + MPU-6050 + 홀 센서 + NFC 스티커) | 걸음 · 낙상 · 맞대기 감지, 핫스팟 와이파이로 Supabase 함수 호출 |
| 웹 `apps/web` | Next.js 16 · React 19 · TypeScript · Tailwind 4 | 모든 화면. Supabase 로그인 · RPC · 실시간 구독 |
| 서버 (별도 저장소 `pairy-platform-server`) | Node.js · Express 5 · TypeScript | 꺼진 폰 대신 SOS 자동 전송, 받는 사람에게 푸시 발송 |
| 공용 `packages/shared` | TypeScript | DB와 맞춘 타입, `PairyApi` 인터페이스, 상태 전이 규칙 |
| DB | Supabase (PostgreSQL · Auth · Realtime) | 테이블 · RLS · RPC. 데이터 규칙의 최종 판단 |
| 앱 `apps/mobile` | React Native (Expo) | 웹 화면 + 푸시 · iPhone NFC · 블루투스 |

구조 그림과 SOS 흐름은 `docs/architecture.md`, 키링 연동은 `docs/keyring-server.md`.

## 3. 화면 목록

하단 탭: **홈 · 친구 · 맞대기 · 팸 · 마이** (맞대기 = `/nfc`). 화면 모양 규칙은 `docs/design-handoff.md`

### 3-1. 시작 · 계정

| 화면 ID | 경로 | 기능 |
|---|---|---|
| 09_landing_desktop_1 | `/` | 랜딩 (로그인 없이 공개). 서비스 소개, 시작하기 |
| 00_start | `/start` | 시작하기 · 로그인 선택. 로그인 안 한 사람이 앱 주소를 열면 여기로 (`?next=` 유지) |
| 00_signup | `/signup` | 회원가입 2단계: ① 이메일 · 비밀번호 ② 이름 · @아이디 · 관심 태그 (명함에 바로 반영) |
| 00_login | `/login` | 로그인. 끝나면 `?next=` 주소로 복귀 (NFC로 받은 명함 · 팸 초대가 끊기지 않게) |
| 마이 | `/my` | 내 정보, 명함 · 기기 · 안전 설정 · 영수증 메뉴, 로그아웃 |

### 3-2. 홈 · 걸음

| 화면 ID | 경로 | 기능 |
|---|---|---|
| 01_home_1 | `/home` | 오늘 걸음 수(실시간), 키링 연결 상태, 진행 중 낙상 알림, 낙상 감지 설정 요약, 바로가기, 내 팸 |
| 걸음 자세히 | `/steps` | 목표 달성률, 최근 7일, 하루 목표 바꾸기 (1,000~50,000) |
| 16_Receipt | `/receipt` | 오늘의 영수증: 걸음 · 거리(보폭 72cm) · 칼로리(1보 0.04kcal) · 맞대기 · 새 친구 · 보너스, 이미지로 저장 · 공유 |

### 3-3. 친구 · 명함 · NFC

| 화면 ID | 경로 | 기능 |
|---|---|---|
| 05_friends_1 | `/friends` | 친구 목록, 이름 검색, 필터(전체 · 팸 · 최근 · #태그), 즐겨찾기, 받은 요청 수락 · 거절, 삭제 |
| 친구 추가 | `/friends/add` | 친구 번호 · 이름 검색으로 요청 (예전 NFC 주소 `?code=`도 동작) |
| 04_my_card_1 | `/card`, `/card/edit` | 내 명함 보기 · 편집 (이름, @아이디, 소속, 소개, 태그, 인스타 · 비핸스 · 포트폴리오). QR · 링크 공유 |
| 03_card_received_1 | `/card/<친구 번호>?source=nfc\|qr\|link` | 상대 명함 보기 → 친구로 추가 → 팸에 초대하기 |
| 02_nfc_tag_3 | `/nfc` | 내 키링 NFC 스티커에 내 명함 주소 쓰기, 친구 키링 읽기 (Android Chrome) |

### 3-4. 팸

| 화면 ID | 경로 | 기능 |
|---|---|---|
| 내 팸 목록 | `/fam` | 내가 속한 팸, 오늘 함께 걸음 |
| 06_fam_create_1 | `/fam/new` | 이름 · 색 · 멤버 선택, 초대 코드 발급 (`?with=`로 멤버 미리 선택) |
| 07_fam_detail_1 | `/fam/[id]` | 멤버, 오늘 함께 걸음, 멤버끼리 맞대기 횟수, 지금 위험한 멤버, 나가기 · 내보내기(방장) |
| 08_fam_share_1 | `/fam/[id]?share=1` | 초대 코드(`PAIRY-7K2Q`), QR, 링크(`/f/코드`), NFC 태그 쓰기, 코드 새로 받기 |
| 팸 참여 | `/f/<코드>` → `/fam/join?code=` | 초대 미리보기 후 참여 |

### 3-5. 안전 (낙상 · SOS)

| 화면 ID | 경로 | 기능 |
|---|---|---|
| 10_fall_detect | `/fall` | 카운트다운, "괜찮아요" 취소, "지금 바로 도움 요청", 위치 올리기 |
| 11_fall_sos_sent | `/fall/[id]/sent` | 전송 시각, 받는 사람별 응답(확인 · 전화 중 · 가는 중), "괜찮아요"로 종료 |
| 14_danger_alert | `/alerts/[id]` | 받는 사람 화면: 누가 · 언제 · 어디서(지도), 응답 버튼, 119 전화 |
| 알림 목록 | `/alerts` | 진행 중 알림, 내 낙상 + 받은 알림 기록 |
| 15_danger_settings | `/settings/safety` | 낙상 감지 켜기/끄기, 민감도 3단계, 대기 시간(5~60초), 알림 대상(팸 · 친구), 안전 구역 · 무움직임 알림(예정) |
| 전역 알림 | 모든 화면 | 팸 · 친구가 넘어지면 실시간으로 화면 위에 알림 (`AlertListener`) |

### 3-6. 기기

| 화면 ID | 경로 | 기능 |
|---|---|---|
| 12_device_scan · 13_device_connected | `/device` | 새 키링 등록(기기 ID + 비밀키 한 번만 표시), 연결 상태(45초 안 보고 = 연결됨), 비밀키 재발급, 삭제 (이름 변경은 DB 함수만 있고 화면 없음) |
| 시리얼 모니터 | `/monitor` | USB · 블루투스로 키링 센서 값(X · Y · Z, g) 그래프 (Chrome · Edge, 개발 · 시연용) |

## 4. 기능별 규칙

### 4-1. 계정 · 프로필
- 가입하면 DB 트리거가 `profiles`와 `safety_settings`를 자동으로 만듭니다.
- 친구 번호(6자리)는 자동 발급, 겹치지 않음.
- @아이디는 대소문자 구분 없이 한 사람만. 명함 글자 수: 이름 20 · 아이디 2~30 · 소속 30 · 소개 60 · 태그 6개 × 12자 · 링크 40/200.
- 이메일 인증 때문에 가입 직후 저장 못 한 이름 · 아이디 · 태그는 첫 로그인 때 저장.
- 전화번호는 받지 않음. 긴급 알림의 전화 버튼은 119.

### 4-2. 걸음
- 키링은 지난 보고 이후 **늘어난 걸음만** 보내고, 서버가 KST 오늘 날짜에 더합니다.
- 같은 보고가 두 번 와도 한 번만 더함 (`boot_id` + `seq`). 한 번에 2,000보 넘는 값은 버림.
- 홈 · 걸음 화면은 실시간 구독으로 바로 갱신.

### 4-3. 친구 · 명함
- 추가 방법: 친구 번호, 이름 검색, NFC, QR, 링크, 키링 맞대기.
- 친구 번호 · 검색은 **요청 → 수락**. NFC · 키링 맞대기는 직접 만난 것으로 보고 **바로 친구**.
- 이미 친구인데 다시 맞대면 맞대기 횟수 +1.
- 상대가 먼저 나에게 요청했으면 내가 요청하는 순간 바로 수락.
- 키링 맞대기: 두 키링이 **8초 안에** 각각 보고하면 서로 짝지음. 같은 사람의 키링끼리는 짝 안 됨.

### 4-4. 팸
- 만든 사람이 방장. 초대 코드 4자리, 7일 뒤 만료, 방장이 새로 발급 가능.
- 인원 기본 20명 (방장이 2~30명 사이로 변경). 꽉 차면 참여 불가.
- 방장은 멤버를 내보낼 수 있고, 자기 자신은 "나가기"만 가능.

### 4-5. 낙상 · SOS

**키링 내부 상태**

| 현재 | 조건 | 다음 |
|---|---|---|
| NORMAL | 가속도 < 0.5g가 3샘플 연속 | FALLING |
| FALLING | 1초 안에 충격 > 민감도 기준 (낮음 2.5g · 보통 2.0g · 높음 1.6g) | CHECK_STILL |
| FALLING | 1초 동안 충격 없음 | NORMAL |
| CHECK_STILL | 1g에서 ±0.35g 이상 움직임 | NORMAL |
| CHECK_STILL | 충격 500ms 이후 2초간 움직임 없음 | ALERT → 서버에 `detected` |
| ALERT | 버튼 | NORMAL → `cancel` |
| ALERT | 대기 시간 초과 | EMERGENCY → `emergency` |
| EMERGENCY | 버튼 2초 길게 | NORMAL → `resolve` |

> 펌웨어 코드에서는 Arduino 상수와 겹치지 않게 `ST_` 접두사를 씁니다.

**서버 알림 상태 `emergency_alerts.status`**

| 현재 | 조건 | 다음 | 비고 |
|---|---|---|---|
| (없음) | 키링 `detected` 또는 앱에서 시작 | `countdown` | 진행 중 카운트다운이 있으면 그걸 돌려줌. 낙상 감지가 꺼져 있으면 시작 안 함 |
| `countdown` | 폰 · 키링에서 취소 | `cancelled` | |
| `countdown` | 시간 초과 · 즉시 요청 | `sent` | 받는 사람을 `alert_recipients`에 기록 |
| `countdown` | 폰 · 키링 모두 꺼짐, 대기 시간 + 30초 | `sent` | `auto_sent = true`. pg_cron 또는 서버가 처리 |
| `sent` | 본인 또는 응답한 받는 사람이 종료 | `resolved` | 이후 변경 불가 |

- 같은 규칙이 `packages/shared`의 `canTransition()`에 있고 테스트로 확인.
- 타이머를 키링이나 폰에만 맡기지 않음. `started_at` + `countdown_seconds`로 DB가 판단하고, 여러 곳에서 동시에 전송해도 한 번만 처리.
- 키링과 폰 어느 쪽에서 눌러도 서로 맞춤 (폰에서 취소 → 키링도 2초 안에 경고 멈춤).
- SOS(수동 도움 요청)는 대기 시간 0초.

**받는 사람 응답 `alert_recipients.status`**
`delivered` → `seen`(확인했어요) → `calling`(전화 거는 중) / `on_the_way`(가는 중). 앞으로만 진행. 알림 전체 `response_status`는 가장 앞선 응답.

**받는 사람:** 설정에 따라 내 팸 멤버 전원(기본 켬) + 친구(기본 끔). 중복 제외.

**위치:** 넘어진 사람 폰의 GPS를 알림 진행 중(`countdown`, `sent`)에만 저장, 끝나면 갱신 중단.

**SOS 푸시 (서버)**
1. 알림이 `sent`가 되면 받는 사람 행이 `pushed_at = null`로 생김
2. 서버가 3초마다 대상과 기기 토큰(`push_tokens`)을 가져옴
3. 보낸 사람만 `pushed_at` 기록 → 서버가 중간에 죽어도 다시 보냄
4. 지금은 로그만 남기고, 앱 단계에서 Expo 푸시 · 웹 푸시 연결. 웹은 그동안 실시간 구독으로 받음

### 4-6. 기기
- 키링은 로그인을 못 하므로 기기마다 **기기 ID + 비밀키(128비트)** 발급. DB에는 sha256 해시만 저장.
- 비밀키는 등록할 때 한 번만 보여 줌. 잃어버리면 재발급(예전 키 즉시 무효).
- 키링은 `device_report`(10초마다, 경고 중엔 2초) · `device_fall` · `device_meet`만 호출 가능.
- 웹에서 바꾼 설정(낙상 감지 켜기/끄기, 민감도, 대기 시간)은 다음 보고 때 키링에 반영.
- 핫스팟이 없으면 키링은 오프라인 모드(키링 와이파이 `Pariy-Keyring`, `192.168.4.1` 화면)로 동작.

### 4-7. 영수증
- 재료: 오늘 걸음 · 목표 · 오늘 맞대기 · 오늘 새 친구 · 누적 맞대기 (DB `my_receipt()`).
- 걸음이 실시간으로 바뀌면 다시 계산.

## 5. 데이터 모델

| 테이블 | 주요 칼럼 | 규칙 |
|---|---|---|
| `profiles` | id, nickname, friend_code, handle, tags, avatar_emoji, step_goal, affiliation, bio, instagram, behance, portfolio_url | 가입 시 자동 생성. 친구 번호 · @아이디 UNIQUE |
| `daily_steps` | (user_id, day) PK, steps, updated_at | steps ≥ 0, KST 날짜 |
| `friendships` | id, requester_id, addressee_id, status(`pending`/`accepted`), source(`code`/`search`/`nfc`/`keyring`), 양쪽 즐겨찾기, meet_count, accepted_at | 자기 자신 불가, 양방향 중복 방지 UNIQUE(LEAST, GREATEST) |
| `fams` | id, name(1~20자), color, owner_id, invite_code, invite_expires_at, max_members(2~30) | 초대 코드 UNIQUE |
| `fam_members` | (fam_id, user_id) PK, role(`owner`/`member`), joined_at | 팸 · 사용자 삭제 시 CASCADE |
| `safety_settings` | user_id PK, fall_detection_enabled, fall_sensitivity(`low`/`normal`/`high`), wait_seconds(5~60), notify_fams, notify_friends, geofence_enabled, inactivity_alert_enabled | 가입 시 자동 생성 |
| `emergency_alerts` | id, user_id, kind(`fall`/`sos`), trigger_source(`keyring`/`manual`/`test`), status, countdown_seconds, send_reason(`timeout`/`manual`/`auto`), auto_sent, 시각들, response_status, responder_id, notified_count, 위치 | (user_id, started_at), 진행 중 상태 부분 인덱스 |
| `alert_recipients` | (alert_id, user_id) PK, status, updated_at, pushed_at | |
| `devices` | id(=DEVICE_ID), user_id, name, secret_hash, battery, firmware, meet_count, last_seen_at, last_boot_id, last_seq | secret_hash는 본인도 못 읽음 (칼럼 권한) |
| `device_meets` | 맞대기 기록 | 8초 안 짝짓기 |
| `push_tokens` | (user_id, token) PK, platform(`web`/`ios`/`android`/`expo`), last_seen_at | 내 토큰만 읽기 · 쓰기 |

**보안 원칙**
- 모든 테이블 RLS. 친구 · 팸 · 낙상 알림 · 기기는 테이블 직접 쓰기 금지, RPC 함수로만 변경.
- 로그인 안 한 사용자(anon)는 테이블에 접근 못 함. 키링은 비밀키를 확인하는 `device_*` 함수만.
- 서버 전용 함수(`pending_push_deliveries`, `mark_push_delivered`, `flush_expired_countdowns`)는 `service_role`만 실행. service_role 키는 서버 환경 변수에만.
- `NEXT_PUBLIC_`에는 Supabase URL과 anon 키만. 푸시 · PR마다 gitleaks로 키 유출 검사.

## 6. 예외 처리

| 상황 | 처리 |
|---|---|
| Supabase 값이 없음 | 웹은 데모 모드(가짜 데이터, 화면 위 `DEMO` 표시), 서버는 작업 없이 `/health`만 |
| 로그인 안 하고 앱 주소 접근 | `/start?next=<원래 주소>`로 보내고 로그인 후 복귀 |
| 이미 로그인했는데 `/start` · `/login` · `/signup` | 홈으로 |
| @아이디 중복 · 글자 수 초과 · 잘못된 링크 | 저장 안 함, 오류 문구 |
| 센서 연결 안 됨 | 키링 화면에 "센서 연결 안 됨", 낙상 감지 안 함 |
| 켤 때 자석이 붙어 있음 | "켤 때 자석 떼기" 안내 (홀 센서 기준값 오류) |
| 키링 45초 넘게 보고 없음 | 홈 · 기기 화면에 "연결 끊김" |
| 틀린 기기 비밀키 | 거부. 재발급 후 예전 키도 거부 |
| 같은 걸음 보고 중복 · 이상한 값 | 무시 |
| 친구 요청 이미 보냄 | `REQUEST_ALREADY_SENT` |
| 상대가 먼저 나에게 요청 | 바로 수락 |
| 내 친구 번호로 명함 열기 | 내 명함 화면으로 |
| 이미 친구인 명함 열기 | "이미 친구예요" |
| 초대 코드 없음 · 만료 · 팸 꽉 참 | 오류 문구, 참여 안 됨 |
| 진행 중 카운트다운이 있는데 또 낙상 | 새로 만들지 않고 기존 알림 |
| 낙상 감지를 꺼 둠 | 낙상 알림 시작 안 함 (수동 SOS는 가능) |
| 취소를 두 번 | 이미 `cancelled`면 그대로 |
| 전송된 뒤 취소 | `ALERT_ALREADY_SENT`, "괜찮아요"로 종료 안내 |
| 폰에서 취소했는데 키링이 늦게 `emergency` | `cancelled` 유지, 키링 정상 복귀 |
| `detected` 없이 `emergency`만 도착 | 알림을 만들고 바로 `sent` |
| 폰 · 키링 모두 꺼짐 | 대기 시간 + 30초 뒤 자동 전송 |
| 키링 응급 전송 실패 | 3초마다 최대 5분 재시도 |
| 푸시 발송 실패 | `pushed_at` 기록 안 함 → 다음 회차 재시도 |
| 받는 사람 기기 토큰 없음 | 푸시 없이 기록, 웹 실시간 알림으로 받음 |
| 알림 받을 사람 0명 | 홈 · 설정에 인원 수 표시, 팸 만들기 안내 |
| Web NFC 미지원 (iPhone · PC) | QR · 링크로 안내 |

## 7. 결정된 사항

| 주제 | 결정 |
|---|---|
| 키링 → 서버 연결 | 휴대폰 핫스팟(2.4GHz)으로 Supabase 함수 직접 호출. 없으면 오프라인 모드. 앱 단계에서 BLE 추가 |
| 키링 인증 | 기기 ID + 비밀키 (해시 저장, 재발급 가능) |
| 명함 교환 | 키링 NFC 스티커에 내 명함 주소(`/card/<친구 번호>?source=nfc`)를 써 두고 친구 폰이 읽음 |
| 보호자 알림 | 1단계 웹 실시간 알림 → 2단계 서버 푸시(Expo · 웹 푸시). 문자는 비용 확인 후 |
| 위치 | 알림 진행 중에만 폰 GPS 저장 |
| 팸 인원 | 기본 20명, 2~30명 |
| 즉시 요청 · 종료 | 즉시 요청 = 대기 없이 `sent`. 종료 = 본인 또는 응답한 받는 사람이 `resolved` |

## 8. 남은 미정 사항
1. **iPhone NFC:** 웹에서는 불가 → 앱 단계에서 Core NFC
2. **친구 차단:** 차단 상태를 넣을지
3. **안전 구역 · 장시간 무움직임 알림:** 설정만 있고 판단 로직 없음 (서버 작업 후보)
4. **푸시 서비스:** Expo 푸시 vs FCM · APNs 직접
5. **배터리 표시:** 배터리 센서가 없어 `—` (`device_report`의 `p_battery` 자리만 있음)
6. **https 인증서:** 키링이 인증서 확인을 생략 중 (`setInsecure`). 제품화 때 루트 인증서 필요

## 9. v2 구현 상태 (2026-12-22)

같이 찍고 꾸미고 나누는 기능을 더했습니다.

| 기능 | 브랜치 | 화면 | DB (`supabase/migrations`) |
|---|---|---|---|
| 팸 설정 (이름 · 색 · 인원) | `Feat/#1-settings` | `/fam/[id]` | `20261222000000_fam_update` |
| 키링 이름 바꾸기 | `Feat/#1-settings` | `/device` | |
| 테마 5종 · 배경 8종 · 팸 테마 | `Feat/#1-settings` | `/settings/theme` | `20261222010000_fam_theme` |
| 설정 목록 · 계정 · 비밀번호 | `Feat/#1-settings` | `/my`, `/settings/account`, `/auth/reset` | |
| 같이 찍기 · 뽀샵 · 꾸미기 · 앨범 | `Feat/#2-booth` | `/booth`, `/booth/beauty`, `/booth/[id]/edit`, `/photo/[id]`, `/photos` | `20261222020000_photos` |
| 증명사진 | `Feat/#2-booth` | `/booth/id` | |
| 포카 · 학생증 카드 · 바인더 | `Feat/#2-booth` | `/booth/pocha`, `/booth/pocha/id-card`, `/binder` | `20261222030000_card_photo` |
| 팸 스티커북 | `Feat/#3-fam-book` | `/fam/[id]/book`, `/fam/[id]/book/[day]` | `20261222040000_fam_book` |
| 영수증 꾸미기 | `Feat/#3-fam-book` | `/receipt/deco` | |
| 신고 · 차단 · 계정 삭제 · 약관 | `Feat/#4-trust-safety` | `/settings/blocks`, `/terms`, `/privacy` | `20261222050000_trust_safety` |
| 홈 화면 설치 · 푸시 · 알림 설정 | `Feat/#5-push-app` | `/settings/notifications` | `20261222060000_notifications` |
| iOS · Android 앱 | `Feat/#5-push-app` | `apps/mobile` | |
| 직접 만든 스티커 37종 · 배경 9종 · 학생증 카드 6종 | `Feat/#6-purikura` | 전체 | |
| 증명사진 사진관 (오려 내기 개선, 그라데이션 배경, 모눈 인화지) | `Feat/#6-purikura` | `/booth/id` | |
| 프리쿠라 꾸미기 (네온펜, 손글씨, 배경 · 앞 프레임, 필터) | `Feat/#6-purikura` | `/booth/[id]/edit` | |
| 기계 연출 (부스 조명 · 스트로보 · 인화, 영수증 출력, 학생증 발급, 페어리 감지 우웅) | `Feat/#6-purikura` | `/booth`, `/booth/id`, `/receipt`, `/booth/pocha/id-card`, `/nfc`, `/card/[code]` | |
| 펼친 6공 바인더 (커버 4종, 포켓에 쏙) | `Feat/#7-binder-social` | `/binder` | |
| 피드 · 프로필 · 친구 연락처 편집 · 포트폴리오 | `Feat/#7-binder-social` | `/feed`, `/u/[code]`, `/post/new`, `/friends`, `/card`, `/my` | `20261222070000_social` |
| 디카 촬영 화면 · 금속 출구 · 세로 3컷 | `Feat/#8-digicam` | `/booth`, `/booth/id` | |
| 월별 다이어리 (사진 틀 5종 · 테이프 6종 · 종이 8종) | `Feat/#9-diary` | `/binder/diary` | `20261222080000_diary` |
| 다이어리 틀 새로 만들기 (틀 11종 · 레이아웃 7종 · 배경 19종과 내 사진) | `Feat/#9-diary` | `/binder/diary` | `20261222090000_diary_photo_paper` |
| 스티커 71종 추가 · 테마별 서랍 · 최근 쓴 스티커 | `Mod/#10-sticker-card` | 꾸미기 화면 전체 | 없음 |
| 학교 학생증 4종 원본 복원 (학교 · 한국 / 일본 / 사립 벚꽃고 / 私立 桜華学園) | `Mod/#10-sticker-card` | `/booth/pocha/id-card` | 없음 |
| 포카 · 학생증 바로가기 (홈 "만들고 꾸미기", 사진 탭, 바인더) | `Mod/#10-sticker-card` | `/home`, `/binder` | 없음 |
| 사진에 이름 자동으로 안 넣기 | `Mod/#10-sticker-card` | `/booth`, `/booth/pocha` | 없음 |
| 홈 아이콘 · 네컷을 "스티커사진"으로 | `Mod/#10-sticker-card` | `/home`, `/booth` | |
| 푸시 발송 (서버 저장소) | `Feat/#1-push-senders` | | |
| 하루 한 장 다이어리 · 팸 스티커북 갤러리 | `Feat/#11-diary-journal` | `/binder/diary`, `/fam/[id]/book` | `20261222100000_diary_days` |

**정한 것 (8장의 미정 사항 포함)**
- 얼굴 보정은 폰 안에서만 처리. 원본도 함께 저장하고 찍은 사람만 봄
- 한 폰으로 같이 찍기만. 두 폰 동시 촬영은 하지 않음
- 로그인 없이 열리는 사진 링크는 아예 없음 (미성년 사용자 보호). 신고 · 차단 추가, 가입은 만 14세 이상
- 차단하면 친구가 끊기고 서로 명함 · 사진이 안 보임. 같은 팸이면 팸 안의 SOS는 계속 감
- 바인더 등급: 맞대기 3번 젤리 · 10번 홀로 · 30번 크롬
- 테마와 배경은 기기마다 따로. 다크 모드는 모노 테마의 밤에만
- 낙상 · SOS 알림은 끌 수 없음. 나머지는 종류별로 끄기, 밤 11시~아침 8시에는 모아 둠
- 푸시: 웹은 Web Push(VAPID), 앱은 Expo 푸시. 앱은 배포된 웹을 보여 주고 푸시 · NFC · 블루투스 · 공유만 직접 처리

- 스티커 · 테마 배경은 팀이 직접 만든 이미지를 씀 (`apps/web/public`). 새로 그린 것은 반짝 빛 · 글리터 스티커, 체크천 · 글리터 배경, 레이스 프레임
- 프리쿠라는 **직접 그려서 꾸미는 것이 기본**. 필터와 꾸밈 세트는 선택이고, 세트는 기본으로 배경 · 프레임만 바꿈 ("낙서까지"를 켜면 전부)
- 쌓는 순서: 뒤 배경 → 오려 낸 사람 → 앞 프레임 → 네온 손글씨 · 낙서 · 스티커

- 피드 글은 "친구만"이 기본. "모두"로 올려도 로그인한 Pairy 사용자까지만 보이고, **친구가 같이 나온 사진은 친구 공개로만** 올릴 수 있음
- 친구의 이름 · 사진 · 메모를 내 연락처처럼 바꿀 수 있고, 나에게만 보임 (상대에게 알리지 않음)
- 페어리 용도(마이 화면)를 "명함 · 포트폴리오"로 고르면 명함을 눌렀을 때 뒤집히는 대신 포트폴리오가 열림
- 증명사진 인화지는 사진관 기본 양식 (모눈 1mm, 4×2장, 가운데 안내문, 재단 표시, 영수증 칸). 안내문은 일본어 · 한국어
- 학생증은 발급할 때 손글씨와 "발급완료" 도장이 찍힘. 관공서 직인처럼 보이지 않게 PAIRY 이름만 넣음
- 촬영 화면은 디카 모양 (핑크 · 실버 · 블랙, 기기마다 따로). 가운데 버튼이 셔터, 꽃 버튼이 프레임 · 배경 메뉴
- 학교 학생증은 팀이 만든 그림을 그대로 씀. 학교 이름을 직접 쓰는 2종은 교장 이름 칸에 늘 PAIRY가 들어가고, 학교 카드 4종에는 작게 PAIRY DECO CARD 표시. 학번 · 학년 · 반 · 생년월일은 쓰고 싶은 사람만 씀
- 학교 이름이 짧으면(2~4글자) "학생증" 글자 옆에 붙임. 발급 도장은 장면에서만 찍히고 저장되는 카드에는 남지 않음
- 메모지 · 폴더 · 종이 소품 11종은 앱이 직접 그림 (`lib/memo-draw.ts`). 다이어리와 팸 스티커북에서 같이 씀
- 오늘의 영수증은 영수증형 · 티켓형 두 가지, 색 6종 (`lib/receipt-draw.ts`)
- 일기는 300자까지 여러 줄, 글씨체 10종. 길면 종이가 아래로 늘어남
- 다이어리 BGM은 하루 10곡까지. 유튜브 · 스포티파이 · 애플 뮤직 · 사운드클라우드만 안에서 재생하고, 멜론 등은 링크로 염. 음원은 저장하지 않음
- 네컷 · 꾸밈 세트 · 포카에 이름을 저절로 넣지 않음. 네컷은 꾸미기 › 스탬프에서 켜고, 포카는 이름 칸에 직접 씀
- 스티커는 테마 9개로 나눔(`lib/stickers.ts`의 `STICKER_GROUPS`). 한 스티커는 한 테마에만. 상표 · 캐릭터 · 특정 제품 모양이 있는 그림은 넣지 않음
- 다이어리는 하루 한 장: 날짜 + 붙이는 판 + 한 줄 일기(40자). 빈 장에 사진을 고르면 장수에 맞게 저절로 배치되고, 빈칸을 누르면 바로 사진 고르기가 열림. 고른 사진을 한 번 더 누르면 비율 · 위치 · 확대를 맞춤. 틀 정보는 `FRAMES`, 배치는 `LAYOUTS`(`lib/diary.ts`), 틀 그림은 `public/frames`. 틀은 전부 직접 디자인한 것이고 핀터레스트 이미지를 따라 그리지 않음
- 날짜를 옮기면 그 사이 날짜만큼 종이가 넘어감 (`PageFlip`, 최대 14장, 동작 줄이기를 켜면 바로 바뀜). 며칠 만에 열면 마지막으로 연 날에서 오늘까지 넘어감. 앞날은 못 씀
- 그날의 영수증(`my_day_receipt`)과 티켓(영화 · 공연 · 전시 · 여행 · 카페)을 붙일 수 있음. 모아보기는 달마다 갤러리로
- 다이어리는 나만 보고 저절로 저장됨. 이미지로 만들면 앨범에 들어가고, 피드에는 친구 공개로만 올릴 수 있음 (친구 얼굴이 섞여 있을 수 있어서)
- 번쩍이는 연출은 폰의 "움직임 줄이기"를 켜면 모두 꺼짐

**아직 없는 것**
- 좋아요 · 댓글 푸시 알림
- 안전 구역 · 무움직임 알림: 판단 로직이 없어 설정 화면에 "준비 중"으로만 표시
- 신고 처리 화면: `reports` 표를 Supabase 대시보드에서 직접 확인
- 앱이 BLE로 받은 걸음 · 낙상을 서버로 보내는 기능: 지금은 실시간 데이터 화면에서 보기만. 기록은 키링이 핫스팟으로 보냄
- 약관 · 개인정보처리방침의 운영자 이름 · 문의 이메일 · 시행일 (`apps/web/src/lib/legal.ts`)
- 사진 보관 기간과 용량 제한
