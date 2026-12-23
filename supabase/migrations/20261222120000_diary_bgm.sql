-- =============================================================
--  다이어리: 여러 줄 일기(300자) · 글씨체 · 그날의 BGM
--  20261222100000_diary_days.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
alter table public.diary_days drop constraint if exists diary_days_note_check;
alter table public.diary_days add constraint diary_days_note_check check (char_length(note) <= 320);
alter table public.diary_days add column if not exists font text not null default 'pen';
alter table public.diary_days add column if not exists bgm jsonb not null default '[]';
alter table public.diary_days drop constraint if exists diary_days_font_check;
alter table public.diary_days add constraint diary_days_font_check check (char_length(font) <= 20);
alter table public.diary_days drop constraint if exists diary_days_bgm_check;
alter table public.diary_days add constraint diary_days_bgm_check check (jsonb_typeof(bgm) = 'array' and jsonb_array_length(bgm) <= 10 and pg_column_size(bgm) < 8000);

drop function if exists public.save_diary(date, text, text, jsonb, jsonb);
create or replace function public.save_diary(p_day date, p_paper text, p_note text, p_items jsonb, p_strokes jsonb, p_font text default 'pen', p_bgm jsonb default '[]')
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_day > kst_today() then raise exception 'DIARY_FUTURE_DAY'; end if;
  if jsonb_array_length(p_items) > 80 or pg_column_size(p_items) + pg_column_size(p_strokes) > 600000 then raise exception 'DIARY_PAGE_FULL'; end if;
  insert into diary_days (user_id, day, paper, note, items, strokes, font, bgm)
  values (auth.uid(), p_day, p_paper, p_note, p_items, p_strokes, p_font, p_bgm)
  on conflict (user_id, day) do update
    set paper = p_paper, note = p_note, items = p_items, strokes = p_strokes, font = p_font, bgm = p_bgm, updated_at = now();
end $$;
revoke execute on function public.save_diary(date, text, text, jsonb, jsonb, text, jsonb) from public, anon;
grant execute on function public.save_diary(date, text, text, jsonb, jsonb, text, jsonb) to authenticated;
