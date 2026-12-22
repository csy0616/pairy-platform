-- =============================================================
--  같이 찍은 사진 (포토부스 · 증명사진 · 포카) + 방금 맞댄 친구
--
--  photos        사진 한 장. 파일은 Storage 의 비공개 버킷 photos 에 <주인 id>/<사진 id>.jpg
--                꾸미기 · 보정 전 원본은 <주인 id>/<사진 id>-original.jpg  -> 찍은 사람만 볼 수 있음
--  photo_people  같이 찍은 사람. 각자 앨범에 보이고, 각자 숨길 수 있음
--
--  볼 수 있는 사람: 찍은 사람 + 같이 찍은 사람. 공개 링크는 만들지 않음
--  쓰기는 함수로만. 여러 번 실행해도 안전.
-- =============================================================

create table if not exists public.photos (
  id           uuid primary key,
  owner_id     uuid not null references auth.users(id) on delete cascade,
  kind         text not null check (kind in ('booth', 'id', 'pocha', 'student', 'receipt')),
  width        int  not null check (width between 1 and 6000),
  height       int  not null check (height between 1 and 6000),
  has_original boolean not null default false,
  created_at   timestamptz not null default now()
);
create index if not exists photos_owner_idx on public.photos(owner_id, created_at desc);

create table if not exists public.photo_people (
  photo_id uuid not null references public.photos(id) on delete cascade,
  user_id  uuid not null references auth.users(id) on delete cascade,
  hidden   boolean not null default false,
  primary key (photo_id, user_id)
);
create index if not exists photo_people_user_idx on public.photo_people(user_id);

-- 사진을 볼 수 있는지. 다음 SQL(명함 · 스티커북)이 이 함수에 경우를 더함
create or replace function public.can_read_photo(p_photo_id uuid, p_viewer uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from photos where id = p_photo_id and owner_id = p_viewer)
      or exists (select 1 from photo_people where photo_id = p_photo_id and user_id = p_viewer);
$$;

alter table public.photos enable row level security;
alter table public.photo_people enable row level security;
drop policy if exists "photos_read" on public.photos;
create policy "photos_read" on public.photos for select to authenticated
  using (owner_id = auth.uid() or public.can_read_photo(id));
drop policy if exists "photo_people_read" on public.photo_people;
create policy "photo_people_read" on public.photo_people for select to authenticated
  using (user_id = auth.uid() or public.can_read_photo(photo_id));

revoke insert, update, delete on public.photos, public.photo_people from anon, authenticated;
grant select on public.photos, public.photo_people to authenticated;

-- 파일을 먼저 올린 뒤 부름. 같이 찍은 사람은 친구만 넣을 수 있음
create or replace function public.create_photo(
  p_id uuid, p_kind text, p_width int, p_height int, p_has_original boolean, p_people uuid[] default '{}')
returns public.photos
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); ph photos; who uuid;
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if cardinality(p_people) > 10 then raise exception 'TOO_MANY_PEOPLE'; end if;
  if (select count(*) from photos where owner_id = me and created_at > now() - interval '1 day') >= 200 then
    raise exception 'PHOTO_LIMIT';
  end if;
  insert into photos (id, owner_id, kind, width, height, has_original)
  values (p_id, me, p_kind, p_width, p_height, coalesce(p_has_original, false)) returning * into ph;
  foreach who in array coalesce(p_people, '{}') loop
    if who <> me then
      if not are_friends(me, who) then raise exception 'FRIEND_NOT_FOUND'; end if;
      insert into photo_people (photo_id, user_id) values (p_id, who) on conflict do nothing;
    end if;
  end loop;
  return ph;
end $$;

-- 같이 찍힌 사람이 자기 앨범에서 숨기기 · 다시 보이기
create or replace function public.hide_photo(p_photo_id uuid, p_hidden boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update photo_people set hidden = p_hidden where photo_id = p_photo_id and user_id = auth.uid();
  if not found then raise exception 'PHOTO_NOT_FOUND'; end if;
end $$;

-- 찍은 사람만. 파일은 웹이 Storage 에서 먼저 지움
create or replace function public.delete_photo(p_photo_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from photos where id = p_photo_id and owner_id = auth.uid();
  if not found then raise exception 'PHOTO_NOT_FOUND'; end if;
end $$;

-- -------------------------------------------------------------
-- 방금 맞댄 친구: "같이 찍을래요?" 카드
-- -------------------------------------------------------------
alter table public.friendships add column if not exists last_met_at timestamptz;
create or replace function public.touch_last_met()
returns trigger language plpgsql as $$
begin
  if new.meet_count > (case when tg_op = 'INSERT' then 0 else old.meet_count end) then new.last_met_at := now(); end if;
  return new;
end $$;
drop trigger if exists friendships_last_met on public.friendships;
create trigger friendships_last_met before insert or update of meet_count on public.friendships
  for each row execute function public.touch_last_met();

create or replace function public.recent_meets(p_minutes int default 30)
returns table (friend_id uuid, nickname text, meet_count int, met_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.nickname, f.meet_count, f.last_met_at
  from friendships f
  join profiles p on p.id = case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
  where auth.uid() in (f.requester_id, f.addressee_id) and f.status = 'accepted'
    and f.last_met_at > now() - make_interval(mins => least(greatest(p_minutes, 1), 1440))
  order by f.last_met_at desc limit 5;
$$;

revoke execute on function public.can_read_photo(uuid, uuid) from public, anon;
revoke execute on function public.create_photo(uuid, text, int, int, boolean, uuid[]) from public, anon;
revoke execute on function public.hide_photo(uuid, boolean) from public, anon;
revoke execute on function public.delete_photo(uuid) from public, anon;
revoke execute on function public.recent_meets(int) from public, anon;
grant execute on function public.can_read_photo(uuid, uuid) to authenticated;
grant execute on function public.create_photo(uuid, text, int, int, boolean, uuid[]) to authenticated;
grant execute on function public.hide_photo(uuid, boolean) to authenticated;
grant execute on function public.delete_photo(uuid) to authenticated;
grant execute on function public.recent_meets(int) to authenticated;

-- -------------------------------------------------------------
-- Storage: 비공개 버킷 (주소를 알아도 로그인 + 권한이 있어야 열림)
--   storage 스키마가 없는 로컬 Postgres 테스트에서는 건너뜀
-- -------------------------------------------------------------
create or replace function public.photo_id_from_path(p_name text)
returns uuid language sql immutable as $$
  select nullif(substring(p_name from '^[0-9a-f-]{36}/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jpg$'), '')::uuid;
$$;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('photos', 'photos', false, 5242880, array['image/jpeg'])
    on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

    execute 'drop policy if exists "photos_storage_read" on storage.objects';
    execute 'create policy "photos_storage_read" on storage.objects for select to authenticated using (
      bucket_id = ''photos'' and ((storage.foldername(name))[1] = auth.uid()::text or public.can_read_photo(public.photo_id_from_path(name))))';
    execute 'drop policy if exists "photos_storage_insert" on storage.objects';
    execute 'create policy "photos_storage_insert" on storage.objects for insert to authenticated with check (
      bucket_id = ''photos'' and (storage.foldername(name))[1] = auth.uid()::text)';
    execute 'drop policy if exists "photos_storage_delete" on storage.objects';
    execute 'create policy "photos_storage_delete" on storage.objects for delete to authenticated using (
      bucket_id = ''photos'' and (storage.foldername(name))[1] = auth.uid()::text)';
  end if;
end $$;
