-- =============================================================
--  포카 명함: 대표 사진 · 테두리
--    profiles.card_photo_id  내가 찍은 사진만. 고르면 내 명함을 여는 (로그인한) 사람이 볼 수 있음
--    profiles.card_theme     jelly · holo · chrome
--  20261222020000_photos.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
alter table public.profiles add column if not exists card_photo_id uuid references public.photos(id) on delete set null;
alter table public.profiles add column if not exists card_theme text not null default 'jelly';
alter table public.profiles drop constraint if exists profiles_card_theme_check;
alter table public.profiles add constraint profiles_card_theme_check check (card_theme in ('jelly', 'holo', 'chrome'));
create index if not exists profiles_card_photo_idx on public.profiles(card_photo_id) where card_photo_id is not null;

-- 남의 사진 id 를 내 명함에 넣으면 그 사진이 공개돼 버리므로, 어떤 길로 바꾸든 주인을 확인
create or replace function public.check_card_photo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.card_photo_id is not null and not exists (select 1 from photos where id = new.card_photo_id and owner_id = new.id) then
    raise exception 'PHOTO_NOT_FOUND';
  end if;
  return new;
end $$;
drop trigger if exists profiles_check_card_photo on public.profiles;
create trigger profiles_check_card_photo before insert or update of card_photo_id on public.profiles
  for each row execute function public.check_card_photo();

-- null 을 넘기면 그대로 둠. 사진을 빼려면 p_clear = true
create or replace function public.set_card_style(p_photo_id uuid default null, p_theme text default null, p_clear boolean default false)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_theme is not null and p_theme not in ('jelly', 'holo', 'chrome') then raise exception 'INVALID_THEME'; end if;
  update profiles set
    card_photo_id = case when p_clear then null else coalesce(p_photo_id, card_photo_id) end,
    card_theme = coalesce(p_theme, card_theme)
  where id = auth.uid();
end $$;
revoke execute on function public.set_card_style(uuid, text, boolean) from public, anon;
grant execute on function public.set_card_style(uuid, text, boolean) to authenticated;

create or replace function public.can_read_photo(p_photo_id uuid, p_viewer uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from photos where id = p_photo_id and owner_id = p_viewer)
      or exists (select 1 from photo_people where photo_id = p_photo_id and user_id = p_viewer)
      or (p_viewer is not null and exists (select 1 from profiles where card_photo_id = p_photo_id)); -- 누군가의 명함 대표 사진
$$;
