-- =============================================================
--  페어리 키우기: 할 일 · 일정 · 목표, 별사탕, 페어리
--  20261224020000_binder_photos.sql 다음에 실행. 여러 번 실행해도 안전.
--  별사탕은 받은 기록(fairy_candies)으로만 셈. 해냄을 껐다 켜도 같은 일로는 한 번만, 하루 8개까지
-- =============================================================
create table if not exists public.fairies (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name    text not null default '페어리' check (char_length(name) between 1 and 8),
  fed     int  not null default 0 check (fed >= 0),
  fed_at  timestamptz,
  room    text not null default 'room' check (char_length(room) <= 20),
  wear    text not null default '' check (char_length(wear) <= 20),
  born    date not null default (now() at time zone 'Asia/Seoul')::date
);
create table if not exists public.plans (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('habit', 'event', 'goal')),
  title      text not null check (char_length(title) between 1 and 24),
  days       smallint[] not null default '{}' check (cardinality(days) <= 7 and days <@ array[0,1,2,3,4,5,6]::smallint[]),
  day        date,
  at         text check (at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  steps      jsonb not null default '[]' check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) <= 8 and pg_column_size(steps) < 3000),
  since      date not null default (now() at time zone 'Asia/Seoul')::date,
  until      date,
  created_at timestamptz not null default now(),
  check (kind <> 'event' or day is not null),
  check (kind <> 'habit' or cardinality(days) > 0)
);
create index if not exists plans_user_idx on public.plans(user_id);
create table if not exists public.plan_checks (
  plan_id uuid not null references public.plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  primary key (plan_id, day)
);
create index if not exists plan_checks_user_idx on public.plan_checks(user_id, day);
create table if not exists public.fairy_candies (
  user_id uuid not null references auth.users(id) on delete cascade,
  source  text not null check (char_length(source) <= 80),
  day     date not null default (now() at time zone 'Asia/Seoul')::date,
  primary key (user_id, source)
);

do $$
declare t text;
begin
  foreach t in array array['fairies', 'plans', 'plan_checks', 'fairy_candies'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s_read" on public.%I', t, t);
    execute format('create policy "%s_read" on public.%I for select to authenticated using (user_id = auth.uid())', t, t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

-- 별사탕 하나. 이미 받은 일이거나 오늘 다 받았으면 false. (화면에서 바로 부를 수 없음)
create or replace function public.give_candy(p_user uuid, p_source text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('candy' || p_user::text));
  if (select count(*) from fairy_candies where user_id = p_user and day = kst_today() and source not like 'welcome:%') >= 8 then return false; end if;
  insert into fairy_candies (user_id, source, day) values (p_user, p_source, kst_today()) on conflict do nothing;
  return found;
end $$;
revoke execute on function public.give_candy(uuid, text) from public, anon, authenticated;

create or replace function public.fairy_json(p_user uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', f.name, 'fed', f.fed, 'fed_at', f.fed_at, 'room', f.room, 'wear', f.wear, 'born', f.born,
    'candies', greatest(0, (select count(*) from fairy_candies where user_id = p_user) - f.fed))
  from fairies f where f.user_id = p_user;
$$;
revoke execute on function public.fairy_json(uuid) from public, anon, authenticated;

create or replace function public.my_fairy()
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  insert into fairies (user_id) values (me) on conflict do nothing;
  if found then
    insert into fairy_candies (user_id, source) select me, 'welcome:' || n from generate_series(1, 3) n on conflict do nothing;
  end if;
  if coalesce((select steps from daily_steps where user_id = me and day = kst_today()), 0) >= coalesce((select step_goal from profiles where id = me), 5000) then
    perform give_candy(me, 'steps:' || kst_today());
  end if;
  return fairy_json(me);
end $$;

create or replace function public.feed_fairy()
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  update fairies f set fed = f.fed + 1, fed_at = now()
   where f.user_id = me and f.fed < (select count(*) from fairy_candies where user_id = me);
  if not found then raise exception 'NO_CANDY'; end if;
  return fairy_json(me);
end $$;

create or replace function public.save_fairy(p_name text default null, p_room text default null, p_wear text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  update fairies set name = coalesce(nullif(btrim(p_name), ''), name), room = coalesce(p_room, room), wear = coalesce(p_wear, wear) where user_id = me;
  return fairy_json(me);
end $$;

create or replace function public.save_plan(p_id uuid, p_kind text, p_title text, p_days smallint[], p_day date, p_at text, p_steps jsonb)
returns public.plans language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r plans;
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_id is null then
    if (select count(*) from plans where user_id = me and until is null) >= 40 then raise exception 'TOO_MANY_PLANS'; end if;
    insert into plans (user_id, kind, title, days, day, at, steps) values (me, p_kind, btrim(p_title), coalesce(p_days, '{}'), p_day, p_at, coalesce(p_steps, '[]')) returning * into r;
  else
    update plans set title = btrim(p_title), days = coalesce(p_days, '{}'), day = p_day, at = p_at, steps = coalesce(p_steps, '[]')
     where id = p_id and user_id = me returning * into r;
    if not found then raise exception 'PLAN_NOT_FOUND'; end if;
  end if;
  return r;
end $$;

-- 되풀이하던 일은 지난 기록이 남게 어제까지로 끝냄. 나머지는 지움
create or replace function public.delete_plan(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update plans set until = kst_today() - 1 where id = p_id and user_id = auth.uid() and kind = 'habit' and since < kst_today();
  if found then return; end if;
  delete from plans where id = p_id and user_id = auth.uid();
end $$;

-- 별사탕은 오늘과 어제 것까지만 (지난 날을 몰아서 눌러도 안 줌)
create or replace function public.check_plan(p_id uuid, p_day date, p_on boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from plans where id = p_id and user_id = me) then raise exception 'PLAN_NOT_FOUND'; end if;
  if p_day > kst_today() then raise exception 'PLAN_FUTURE_DAY'; end if;
  if not p_on then
    delete from plan_checks where plan_id = p_id and day = p_day;
    return false;
  end if;
  insert into plan_checks (plan_id, user_id, day) values (p_id, me, p_day) on conflict do nothing;
  return p_day >= kst_today() - 1 and give_candy(me, 'plan:' || p_id || ':' || p_day);
end $$;

create or replace function public.check_step(p_id uuid, p_index int, p_on boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  update plans set steps = jsonb_set(steps, array[p_index::text, 'done'], to_jsonb(p_on), false)
   where id = p_id and user_id = me and p_index between 0 and jsonb_array_length(steps) - 1;
  if not found then raise exception 'PLAN_NOT_FOUND'; end if;
  return p_on and give_candy(me, 'step:' || p_id || ':' || p_index);
end $$;

do $$
declare f text;
begin
  foreach f in array array['my_fairy()', 'feed_fairy()', 'save_fairy(text, text, text)', 'save_plan(uuid, text, text, smallint[], date, text, jsonb)', 'delete_plan(uuid)', 'check_plan(uuid, date, boolean)', 'check_step(uuid, int, boolean)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
