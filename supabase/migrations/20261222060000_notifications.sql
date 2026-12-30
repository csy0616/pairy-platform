-- =============================================================
--  알림 설정 + SOS 가 아닌 알림의 보낼 편지함(push_outbox)
--
--    notification_settings  종류별 켜기/끄기, 밤에는 조용히(밤 11시~아침 8시)
--    push_outbox            트리거가 넣고 서버(pairy-platform-server)가 꺼내 보냄
--  낙상 · SOS 는 여기를 거치지 않음: 설정과 상관없이 alert_recipients 로 바로 감
--  20261222050000_trust_safety.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
create table if not exists public.notification_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  friend  boolean not null default true,   -- 친구 요청 · 새 친구
  fam     boolean not null default true,   -- 팸에 들어감
  book    boolean not null default true,   -- 스티커북에 새 사진
  goal    boolean not null default false,  -- 걸음 목표 달성
  receipt boolean not null default true,   -- 밤 9시 영수증
  quiet   boolean not null default true    -- 밤 11시~아침 8시에는 모아 두기
);
alter table public.notification_settings enable row level security;
drop policy if exists "notification_settings_own" on public.notification_settings;
create policy "notification_settings_own" on public.notification_settings
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.notification_settings to authenticated;

create table if not exists public.push_outbox (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('friend', 'fam', 'book', 'goal', 'receipt')),
  title      text not null,
  body       text not null,
  url        text not null,
  dedupe_key text,                 -- 같은 일로 여러 번 보내지 않게
  created_at timestamptz not null default now(),
  sent_at    timestamptz,
  attempts   int not null default 0
);
create unique index if not exists push_outbox_dedupe_idx on public.push_outbox(user_id, dedupe_key) where dedupe_key is not null;
create index if not exists push_outbox_pending_idx on public.push_outbox(created_at) where sent_at is null;
alter table public.push_outbox enable row level security;
revoke all on public.push_outbox from anon, authenticated;

create or replace function public.enqueue_push(p_user uuid, p_kind text, p_title text, p_body text, p_url text, p_dedupe text default null)
returns void language plpgsql security definer set search_path = public as $$
declare s notification_settings;
begin
  select * into s from notification_settings where user_id = p_user;
  -- 설정을 한 번도 안 바꿨으면 줄이 없음 -> 표의 기본값대로
  if not (case p_kind when 'friend' then coalesce(s.friend, true) when 'fam' then coalesce(s.fam, true) when 'book' then coalesce(s.book, true)
                      when 'goal' then coalesce(s.goal, false) when 'receipt' then coalesce(s.receipt, true) end) then return; end if;
  if not exists (select 1 from push_tokens where user_id = p_user) then return; end if; -- 받을 기기가 없으면 쌓지 않음
  insert into push_outbox (user_id, kind, title, body, url, dedupe_key) values (p_user, p_kind, p_title, p_body, p_url, p_dedupe)
  on conflict (user_id, dedupe_key) where dedupe_key is not null do nothing;
end $$;

-- ---------- 트리거: 알림이 실패해도 원래 일(친구 맺기 · 걸음 저장)은 되도록 예외를 삼킴 ----------
create or replace function public.notify_friendship()
returns trigger language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    select nickname into who from profiles where id = new.requester_id;
    perform enqueue_push(new.addressee_id, 'friend', '새 친구 요청', who || '님이 친구가 되고 싶어 해요', '/friends', 'req:' || new.id);
  elsif new.status = 'accepted' and (tg_op = 'INSERT' or old.status = 'pending') then
    select nickname into who from profiles where id = new.addressee_id;
    perform enqueue_push(new.requester_id, 'friend', '새 친구', who || '님과 친구가 됐어요', '/friends', 'acc:' || new.id);
    if tg_op = 'INSERT' then
      select nickname into who from profiles where id = new.requester_id;
      perform enqueue_push(new.addressee_id, 'friend', '새 친구', who || '님과 친구가 됐어요', '/friends', 'acc:' || new.id);
    end if;
  end if;
  return null;
exception when others then
  raise warning 'notify_friendship: %', sqlerrm;
  return null;
end $$;
drop trigger if exists friendships_notify on public.friendships;
create trigger friendships_notify after insert or update of status on public.friendships for each row execute function public.notify_friendship();

create or replace function public.notify_fam_member()
returns trigger language plpgsql security definer set search_path = public as $$
declare f fams;
begin
  if new.user_id = auth.uid() then return null; end if; -- 내가 코드로 들어간 것은 알릴 필요 없음
  select * into f from fams where id = new.fam_id;
  perform enqueue_push(new.user_id, 'fam', f.name, '새 팸에 들어왔어요. 넘어지면 서로 알려 줘요', '/fam/' || f.id, 'fam:' || f.id);
  return null;
exception when others then
  raise warning 'notify_fam_member: %', sqlerrm;
  return null;
end $$;
drop trigger if exists fam_members_notify on public.fam_members;
create trigger fam_members_notify after insert on public.fam_members for each row execute function public.notify_fam_member();

create or replace function public.notify_book_photo()
returns trigger language plpgsql security definer set search_path = public as $$
declare who text; fname text; m uuid;
begin
  if new.kind <> 'photo' then return null; end if;
  select nickname into who from profiles where id = new.author_id;
  select name into fname from fams where id = new.fam_id;
  for m in select user_id from fam_members where fam_id = new.fam_id and user_id <> new.author_id loop
    -- 한 사람이 하루에 여러 장 붙여도 알림은 한 번
    perform enqueue_push(m, 'book', fname, who || '님이 스티커북에 사진을 붙였어요', '/fam/' || new.fam_id || '/book/' || new.day,
                         'book:' || new.fam_id || ':' || new.day || ':' || new.author_id);
  end loop;
  return null;
exception when others then
  raise warning 'notify_book_photo: %', sqlerrm;
  return null;
end $$;
drop trigger if exists fam_book_items_notify on public.fam_book_items;
create trigger fam_book_items_notify after insert on public.fam_book_items for each row execute function public.notify_book_photo();

create or replace function public.notify_step_goal()
returns trigger language plpgsql security definer set search_path = public as $$
declare g int;
begin
  select step_goal into g from profiles where id = new.user_id;
  if new.steps >= g and (tg_op = 'INSERT' or old.steps < g) then
    perform enqueue_push(new.user_id, 'goal', '오늘 목표 달성', '목표 ' || g || '걸음을 채웠어요', '/steps', 'goal:' || new.day);
  end if;
  return null;
exception when others then
  raise warning 'notify_step_goal: %', sqlerrm;
  return null;
end $$;
drop trigger if exists daily_steps_notify on public.daily_steps;
create trigger daily_steps_notify after insert or update of steps on public.daily_steps for each row execute function public.notify_step_goal();

-- ---------- 서버가 부르는 함수 ----------
-- 밤 9시~11시 사이에 서버가 여러 번 불러도 하루에 한 번만 들어감
create or replace function public.enqueue_daily_receipts()
returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0; h int := extract(hour from now() at time zone 'Asia/Seoul');
begin
  if h not in (21, 22) then return 0; end if;
  for r in select s.user_id, s.steps from daily_steps s where s.day = kst_today() and s.steps > 0
             and not exists (select 1 from push_outbox o where o.user_id = s.user_id and o.dedupe_key = 'receipt:' || kst_today()) loop
    perform enqueue_push(r.user_id, 'receipt', '오늘의 갓생 영수증', to_char(r.steps, 'FM999,999') || '보 걸은 하루, 영수증이 나왔어요', '/receipt', 'receipt:' || kst_today());
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.pending_outbox(p_limit int default 100)
returns table (id bigint, user_id uuid, title text, body text, url text, targets jsonb)
language sql stable security definer set search_path = public as $$
  select o.id, o.user_id, o.title, o.body, o.url,
         coalesce((select jsonb_agg(jsonb_build_object('token', t.token, 'platform', t.platform)) from push_tokens t where t.user_id = o.user_id), '[]'::jsonb)
  from push_outbox o left join notification_settings s on s.user_id = o.user_id
  where o.sent_at is null and o.attempts < 5 and o.created_at > now() - interval '12 hours'
    and not (coalesce(s.quiet, true) and (extract(hour from now() at time zone 'Asia/Seoul') >= 23 or extract(hour from now() at time zone 'Asia/Seoul') < 8))
  order by o.id limit least(greatest(p_limit, 1), 500);
$$;

create or replace function public.mark_outbox(p_id bigint, p_ok boolean)
returns void language sql security definer set search_path = public as $$
  update push_outbox set attempts = attempts + 1, sent_at = case when p_ok then now() else sent_at end where id = p_id;
$$;

-- 앱을 지웠거나 알림을 끈 기기의 토큰 정리
create or replace function public.drop_push_token(p_token text)
returns void language sql security definer set search_path = public as $$
  delete from push_tokens where token = p_token;
$$;

-- 이 기기의 토큰 저장. 같은 폰에서 계정을 바꾸면 이전 계정에서 떼어 냄 (남의 SOS 를 받지 않게)
create or replace function public.save_push_token(p_token text, p_platform text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  delete from push_tokens where token = p_token and user_id <> auth.uid();
  insert into push_tokens (user_id, token, platform) values (auth.uid(), p_token, p_platform)
  on conflict (user_id, token) do update set last_seen_at = now(), platform = excluded.platform;
end $$;

do $$
declare f text;
begin
  foreach f in array array['enqueue_push(uuid, text, text, text, text, text)', 'notify_friendship()', 'notify_fam_member()', 'notify_book_photo()', 'notify_step_goal()',
    'enqueue_daily_receipts()', 'pending_outbox(int)', 'mark_outbox(bigint, boolean)', 'drop_push_token(text)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['enqueue_daily_receipts()', 'pending_outbox(int)', 'mark_outbox(bigint, boolean)', 'drop_push_token(text)'] loop
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
revoke execute on function public.save_push_token(text, text) from public, anon;
grant execute on function public.save_push_token(text, text) to authenticated;
