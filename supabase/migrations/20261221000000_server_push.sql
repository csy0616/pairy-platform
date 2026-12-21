-- =============================================================
--  서버(pairy-platform-server 저장소) · 푸시 알림 기반
--
--  무엇을 하나
--    1. push_tokens       : 사용자 기기(웹 브라우저 · 앱)의 푸시 토큰 저장
--    2. alert_recipients.pushed_at : 받는 사람에게 푸시를 보냈는지 기록
--    3. pending_push_deliveries / mark_push_delivered : 서버가 부르는 함수
--    4. flush_expired_countdowns 를 서버(service_role)도 부를 수 있게 함
--       (pg_cron을 못 켜는 환경에서도 서버가 15초마다 대신 실행)
--
--  보안
--    - 서버 전용 함수는 service_role 에만 실행 권한. anon · authenticated 는 못 부름
--    - push_tokens 는 내 토큰만 보고 · 넣고 · 지울 수 있음 (RLS)
--
--  기존 SQL 4개 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================

-- service_role 은 Supabase가 만드는 역할. 로컬 Postgres에서 테스트할 때를 위해 없으면 만듦
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end $$;

-- -------------------------------------------------------------
-- 1. push_tokens
-- -------------------------------------------------------------
create table if not exists public.push_tokens (
  user_id      uuid not null references auth.users(id) on delete cascade,
  token        text not null check (length(token) between 1 and 4096),
  platform     text not null check (platform in ('web', 'ios', 'android', 'expo')),
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (user_id, token)
);

alter table public.push_tokens enable row level security;
drop policy if exists "push_tokens_own" on public.push_tokens;
create policy "push_tokens_own" on public.push_tokens
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.push_tokens to authenticated;

-- -------------------------------------------------------------
-- 2. 받는 사람별 푸시 발송 기록
-- -------------------------------------------------------------
alter table public.alert_recipients add column if not exists pushed_at timestamptz;
create index if not exists alert_recipients_unpushed_idx
  on public.alert_recipients(alert_id) where pushed_at is null;

-- -------------------------------------------------------------
-- 3. 서버가 부르는 함수
-- -------------------------------------------------------------

-- 전송(sent)됐지만 아직 푸시를 안 보낸 (알림, 받는 사람) 목록. 오래된 것부터
create or replace function public.pending_push_deliveries(p_limit int default 50)
returns table (
  alert_id uuid, recipient_id uuid, owner_nickname text, kind text,
  sent_at timestamptz, address text, targets jsonb)
language sql stable security definer set search_path = public as $$
  select r.alert_id, r.user_id, p.nickname, a.kind, a.sent_at, a.address,
         coalesce((select jsonb_agg(jsonb_build_object('token', t.token, 'platform', t.platform) order by t.last_seen_at desc)
                   from push_tokens t where t.user_id = r.user_id), '[]'::jsonb)
  from alert_recipients r
  join emergency_alerts a on a.id = r.alert_id
  join profiles p on p.id = a.user_id
  where r.pushed_at is null
    and a.status = 'sent'
  order by a.sent_at, r.user_id
  limit least(greatest(coalesce(p_limit, 50), 1), 500);
$$;

-- 푸시 보냈음 기록 (두 번 불러도 처음 시각 유지)
create or replace function public.mark_push_delivered(p_alert_id uuid, p_user_id uuid)
returns void language sql security definer set search_path = public as $$
  update alert_recipients set pushed_at = coalesce(pushed_at, now())
  where alert_id = p_alert_id and user_id = p_user_id;
$$;

-- 실행 권한: 서버(service_role)만
revoke execute on function public.pending_push_deliveries(int) from public, anon, authenticated;
revoke execute on function public.mark_push_delivered(uuid, uuid) from public, anon, authenticated;
grant execute on function public.pending_push_deliveries(int) to service_role;
grant execute on function public.mark_push_delivered(uuid, uuid) to service_role;

-- 4. 카운트다운 자동 전송을 서버도 실행할 수 있게 (처음 SQL에서 public 실행 권한을 회수했음)
grant execute on function public.flush_expired_countdowns() to service_role;
