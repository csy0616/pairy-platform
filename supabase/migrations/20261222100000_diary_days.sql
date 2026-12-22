-- =============================================================
--  다이어리를 하루 한 장으로: 한 줄 일기 · 날짜별 영수증
--    diary_pages(달 + 장 번호) -> diary_days(날짜). 써 둔 것이 있으면 그 달의 n일로 옮김
--    paper 는 배경 이름이나 'photo:<사진 id>'. 사진을 볼 수 있는지는 photos 권한이 판단
--  20261222090000_diary_photo_paper.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
create table if not exists public.diary_days (
  user_id    uuid not null references auth.users(id) on delete cascade,
  day        date not null,
  paper      text not null default 'white' check (char_length(paper) <= 60),
  note       text not null default '' check (char_length(note) <= 60),
  items      jsonb not null default '[]' check (jsonb_typeof(items) = 'array'),
  strokes    jsonb not null default '[]' check (jsonb_typeof(strokes) = 'array'),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.diary_days enable row level security;
drop policy if exists "diary_days_read" on public.diary_days;
create policy "diary_days_read" on public.diary_days for select to authenticated using (user_id = auth.uid());
revoke all on public.diary_days from anon, authenticated;
grant select on public.diary_days to authenticated;

do $$
begin
  if to_regclass('public.diary_pages') is not null then
    insert into diary_days (user_id, day, paper, items, strokes, updated_at)
    select user_id, (month || '-' || lpad(page::text, 2, '0'))::date, paper, items, strokes, updated_at from diary_pages
    on conflict do nothing;
  end if;
end $$;
drop function if exists public.save_diary_page(text, int, text, jsonb, jsonb);
drop function if exists public.delete_diary_page(text, int);
drop table if exists public.diary_pages;

create or replace function public.save_diary(p_day date, p_paper text, p_note text, p_items jsonb, p_strokes jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_day > kst_today() then raise exception 'DIARY_FUTURE_DAY'; end if;
  if jsonb_array_length(p_items) > 80 or pg_column_size(p_items) + pg_column_size(p_strokes) > 600000 then raise exception 'DIARY_PAGE_FULL'; end if;
  insert into diary_days (user_id, day, paper, note, items, strokes) values (auth.uid(), p_day, p_paper, p_note, p_items, p_strokes)
  on conflict (user_id, day) do update set paper = p_paper, note = p_note, items = p_items, strokes = p_strokes, updated_at = now();
end $$;

create or replace function public.delete_diary(p_day date)
returns void language sql security definer set search_path = public as $$
  delete from diary_days where user_id = auth.uid() and day = p_day;
$$;

/* 그날의 영수증 재료 (오늘 영수증 my_receipt 와 같은 기준) */
create or replace function public.my_day_receipt(p_day date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a timestamptz := (p_day::timestamp at time zone 'Asia/Seoul');
  b timestamptz := ((p_day + 1)::timestamp at time zone 'Asia/Seoul');
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  return jsonb_build_object(
    'day', p_day,
    'steps', coalesce((select steps from daily_steps where user_id = me and day = p_day), 0),
    'goal', coalesce((select step_goal from profiles where id = me), 5000),
    'meets', (select count(*) from device_meets where user_id = me and created_at >= a and created_at < b),
    'new_friends', (select count(*) from friendships
                     where me in (requester_id, addressee_id) and status = 'accepted' and accepted_at >= a and accepted_at < b));
end $$;

do $$
declare f text;
begin
  foreach f in array array['save_diary(date, text, text, jsonb, jsonb)', 'delete_diary(date)', 'my_day_receipt(date)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
