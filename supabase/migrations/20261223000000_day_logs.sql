-- =============================================================
--  오늘의 영수증: 하루의 목표(공부 · 독서 · 운동 ...)와 달성률, 추천 음악
--  20261222120000_diary_bgm.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
create table if not exists public.day_logs (
  user_id    uuid not null references auth.users(id) on delete cascade,
  day        date not null,
  goals      jsonb not null default '[]' check (jsonb_typeof(goals) = 'array' and jsonb_array_length(goals) <= 6 and pg_column_size(goals) < 2000),
  song       text not null default '' check (char_length(song) <= 40),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.day_logs enable row level security;
drop policy if exists "day_logs_read" on public.day_logs;
create policy "day_logs_read" on public.day_logs for select to authenticated using (user_id = auth.uid());
revoke all on public.day_logs from anon, authenticated;
grant select on public.day_logs to authenticated;

create or replace function public.save_day_log(p_day date, p_goals jsonb, p_song text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_day > kst_today() then raise exception 'DIARY_FUTURE_DAY'; end if;
  insert into day_logs (user_id, day, goals, song) values (auth.uid(), p_day, p_goals, p_song)
  on conflict (user_id, day) do update set goals = p_goals, song = p_song, updated_at = now();
end $$;
revoke execute on function public.save_day_log(date, jsonb, text) from public, anon;
grant execute on function public.save_day_log(date, jsonb, text) to authenticated;
