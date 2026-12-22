-- =============================================================
--  바인더 꾸미기 페이지 (월별 다이어리). 나만 봄
--    한 달에 5장까지. 붙인 것과 그린 선은 jsonb 로 통째로 저장
--    사진은 id 만 적어 두고, 볼 수 있는지는 photos 권한이 그때그때 판단
--  다 꾸민 페이지를 이미지로 저장하면 photos.kind = 'diary'
--  20261222070000_social.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
alter table public.photos drop constraint if exists photos_kind_check;
alter table public.photos add constraint photos_kind_check check (kind in ('booth', 'id', 'pocha', 'student', 'receipt', 'upload', 'diary'));

create table if not exists public.diary_pages (
  user_id    uuid not null references auth.users(id) on delete cascade,
  month      text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  page       int  not null check (page between 1 and 5),
  paper      text not null default 'grid' check (char_length(paper) <= 20),
  items      jsonb not null default '[]' check (jsonb_typeof(items) = 'array'),
  strokes    jsonb not null default '[]' check (jsonb_typeof(strokes) = 'array'),
  updated_at timestamptz not null default now(),
  primary key (user_id, month, page)
);
alter table public.diary_pages enable row level security;
drop policy if exists "diary_pages_read" on public.diary_pages;
create policy "diary_pages_read" on public.diary_pages for select to authenticated using (user_id = auth.uid());
revoke all on public.diary_pages from anon, authenticated;
grant select on public.diary_pages to authenticated;

create or replace function public.save_diary_page(p_month text, p_page int, p_paper text, p_items jsonb, p_strokes jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if jsonb_array_length(p_items) > 80 or pg_column_size(p_items) + pg_column_size(p_strokes) > 600000 then raise exception 'DIARY_PAGE_FULL'; end if;
  insert into diary_pages (user_id, month, page, paper, items, strokes) values (auth.uid(), p_month, p_page, p_paper, p_items, p_strokes)
  on conflict (user_id, month, page) do update set paper = p_paper, items = p_items, strokes = p_strokes, updated_at = now();
end $$;

create or replace function public.delete_diary_page(p_month text, p_page int)
returns void language sql security definer set search_path = public as $$
  delete from diary_pages where user_id = auth.uid() and month = p_month and page = p_page;
$$;

-- 콜라주에는 친구 얼굴이 섞여 있을 수 있고 누구인지 표시가 없으므로, 다이어리 이미지는 친구 공개로만
create or replace function public.create_post(
  p_photo_id uuid, p_kind text, p_audience text, p_title text default null, p_caption text default null, p_link text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); new_id uuid; l text := nullif(trim(p_link), '');
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not exists (select 1 from photos where id = p_photo_id and owner_id = me) then raise exception 'PHOTO_NOT_FOUND'; end if;
  if p_audience = 'everyone' and (exists (select 1 from photo_people where photo_id = p_photo_id)
      or exists (select 1 from photos where id = p_photo_id and kind = 'diary')) then raise exception 'POST_FRIENDS_ONLY'; end if;
  if char_length(trim(p_title)) > 40 or char_length(trim(p_caption)) > 300 or char_length(l) > 200 then raise exception 'TEXT_TOO_LONG'; end if;
  if l is not null and l !~* '^https?://' then raise exception 'INVALID_URL'; end if;
  if (select count(*) from posts where owner_id = me and created_at > now() - interval '1 day') >= 50 then raise exception 'POST_LIMIT'; end if;
  insert into posts (owner_id, photo_id, kind, audience, title, caption, link)
  values (me, p_photo_id, p_kind, p_audience, nullif(trim(p_title), ''), nullif(trim(p_caption), ''), l) returning id into new_id;
  return new_id;
end $$;

do $$
declare f text;
begin
  foreach f in array array['save_diary_page(text, int, text, jsonb, jsonb)', 'delete_diary_page(text, int)', 'create_post(uuid, text, text, text, text, text)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
