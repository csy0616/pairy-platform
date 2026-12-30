-- =============================================================
--  프로필 · 피드 · 포트폴리오 · 친구 연락처 편집
--
--  profiles.avatar_photo_id  프로필 사진 (내가 올린 사진만)
--  profiles.purpose          friends = 친구랑 놀기 / portfolio = 명함 · 포트폴리오 중심
--  friend_notes              내가 저장한 친구 이름 · 사진 · 메모. 나만 볼 수 있음 (상대에게 알리지 않음)
--  posts                     feed = 사진 피드 / work = 포트폴리오 작품
--  post_likes · post_comments
--
--  볼 수 있는 사람: friends = 친구만, everyone = 로그인한 사람 누구나 (차단한 사람 제외)
--  쓰기는 함수로만. 20261222060000_notifications.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================

-- 갤러리에서 바로 올린 사진 (프로필 · 피드). 앨범 목록에는 안 나옴
alter table public.photos drop constraint if exists photos_kind_check;
alter table public.photos add constraint photos_kind_check check (kind in ('booth', 'id', 'pocha', 'student', 'receipt', 'upload'));

alter table public.profiles add column if not exists avatar_photo_id uuid references public.photos(id) on delete set null;
alter table public.profiles add column if not exists purpose text not null default 'friends';
alter table public.profiles drop constraint if exists profiles_purpose_check;
alter table public.profiles add constraint profiles_purpose_check check (purpose in ('friends', 'portfolio'));
create index if not exists profiles_avatar_photo_idx on public.profiles(avatar_photo_id) where avatar_photo_id is not null;

-- 남의 사진 id 를 넣으면 그 사진이 공개돼 버리므로 주인을 확인
create or replace function public.check_avatar_photo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.avatar_photo_id is not null and not exists (select 1 from photos where id = new.avatar_photo_id and owner_id = new.id) then
    raise exception 'PHOTO_NOT_FOUND';
  end if;
  return new;
end $$;
drop trigger if exists profiles_check_avatar_photo on public.profiles;
create trigger profiles_check_avatar_photo before insert or update of avatar_photo_id on public.profiles
  for each row execute function public.check_avatar_photo();

create or replace function public.set_avatar(p_photo_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  update profiles set avatar_photo_id = p_photo_id where id = auth.uid();
end $$;

create or replace function public.set_purpose(p_purpose text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_purpose is null or p_purpose not in ('friends', 'portfolio') then raise exception 'INVALID_PURPOSE'; end if;
  update profiles set purpose = p_purpose where id = auth.uid();
end $$;

-- -------------------------------------------------------------
-- 친구 연락처 편집 (나만 보임)
-- -------------------------------------------------------------
create table if not exists public.friend_notes (
  owner_id   uuid not null references auth.users(id) on delete cascade,
  friend_id  uuid not null references auth.users(id) on delete cascade,
  alias      text check (char_length(alias) <= 20),
  memo       text check (char_length(memo) <= 200),
  photo_id   uuid references public.photos(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (owner_id, friend_id)
);
alter table public.friend_notes enable row level security;
drop policy if exists "friend_notes_read" on public.friend_notes;
create policy "friend_notes_read" on public.friend_notes for select to authenticated using (owner_id = auth.uid());
revoke insert, update, delete on public.friend_notes from anon, authenticated;
grant select on public.friend_notes to authenticated;

-- 셋 다 비우면 줄을 지움
create or replace function public.save_friend_note(p_friend_id uuid, p_alias text, p_memo text, p_photo_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); a text := nullif(trim(p_alias), ''); m text := nullif(trim(p_memo), '');
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not are_friends(me, p_friend_id) then raise exception 'FRIEND_NOT_FOUND'; end if;
  if char_length(a) > 20 or char_length(m) > 200 then raise exception 'TEXT_TOO_LONG'; end if;
  if p_photo_id is not null and not exists (select 1 from photos where id = p_photo_id and owner_id = me) then raise exception 'PHOTO_NOT_FOUND'; end if;
  if a is null and m is null and p_photo_id is null then
    delete from friend_notes where owner_id = me and friend_id = p_friend_id;
    return;
  end if;
  insert into friend_notes (owner_id, friend_id, alias, memo, photo_id) values (me, p_friend_id, a, m, p_photo_id)
  on conflict (owner_id, friend_id) do update set alias = a, memo = m, photo_id = p_photo_id, updated_at = now();
end $$;

-- 화면의 동그라미에 넣을 사진 · 이름: 나 + 친구 + 같은 팸
create or replace function public.my_people()
returns table (user_id uuid, avatar_owner uuid, avatar_photo_id uuid, alias text, memo text, note_photo_id uuid)
language sql stable security definer set search_path = public as $$
  with ids as (
    select auth.uid() as id
    union select case when requester_id = auth.uid() then addressee_id else requester_id end
      from friendships where auth.uid() in (requester_id, addressee_id)
    union select b.user_id from fam_members a join fam_members b on b.fam_id = a.fam_id where a.user_id = auth.uid()
  )
  select p.id, p.id, p.avatar_photo_id, n.alias, n.memo, n.photo_id
  from ids join profiles p on p.id = ids.id
  left join friend_notes n on n.owner_id = auth.uid() and n.friend_id = p.id
  where not has_blocked(p.id, auth.uid())
    and (p.avatar_photo_id is not null or n.owner_id is not null);
$$;

-- -------------------------------------------------------------
-- 피드 · 포트폴리오
-- -------------------------------------------------------------
create table if not exists public.posts (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users(id) on delete cascade,
  photo_id   uuid not null references public.photos(id) on delete cascade,
  kind       text not null default 'feed' check (kind in ('feed', 'work')),
  audience   text not null default 'friends' check (audience in ('friends', 'everyone')),
  title      text check (char_length(title) <= 40),
  caption    text check (char_length(caption) <= 300),
  link       text check (char_length(link) <= 200 and link ~* '^https?://'),
  created_at timestamptz not null default now()
);
create index if not exists posts_owner_idx on public.posts(owner_id, kind, created_at desc);
create index if not exists posts_photo_idx on public.posts(photo_id);

create table if not exists public.post_likes (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create table if not exists public.post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists post_comments_post_idx on public.post_comments(post_id, created_at);

create or replace function public.can_see_post(p_owner uuid, p_audience text, p_viewer uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select p_viewer is not null and (p_owner = p_viewer
    or (not has_blocked(p_owner, p_viewer) and not has_blocked(p_viewer, p_owner)
        and (p_audience = 'everyone' or are_friends(p_owner, p_viewer))));
$$;

-- 표는 함수로만 읽고 씀
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
revoke all on public.posts, public.post_likes, public.post_comments from anon, authenticated;

create or replace function public.can_read_photo(p_photo_id uuid, p_viewer uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from photos where id = p_photo_id and owner_id = p_viewer)
      or exists (select 1 from photo_people where photo_id = p_photo_id and user_id = p_viewer)
      or (p_viewer is not null and exists (select 1 from profiles where p_photo_id in (card_photo_id, avatar_photo_id) and not has_blocked(id, p_viewer)))
      or exists (select 1 from fam_book_items i join fam_members m on m.fam_id = i.fam_id
                 where i.photo_id = p_photo_id and m.user_id = p_viewer)
      or exists (select 1 from posts where photo_id = p_photo_id and can_see_post(owner_id, audience, p_viewer));
$$;

create or replace function public.create_post(
  p_photo_id uuid, p_kind text, p_audience text, p_title text default null, p_caption text default null, p_link text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); new_id uuid; l text := nullif(trim(p_link), '');
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not exists (select 1 from photos where id = p_photo_id and owner_id = me) then raise exception 'PHOTO_NOT_FOUND'; end if;
  -- 친구 얼굴이 나온 사진을 모르는 사람에게까지 열지 않음
  if p_audience = 'everyone' and exists (select 1 from photo_people where photo_id = p_photo_id) then raise exception 'POST_FRIENDS_ONLY'; end if;
  if char_length(trim(p_title)) > 40 or char_length(trim(p_caption)) > 300 or char_length(l) > 200 then raise exception 'TEXT_TOO_LONG'; end if;
  if l is not null and l !~* '^https?://' then raise exception 'INVALID_URL'; end if;
  if (select count(*) from posts where owner_id = me and created_at > now() - interval '1 day') >= 50 then raise exception 'POST_LIMIT'; end if;
  insert into posts (owner_id, photo_id, kind, audience, title, caption, link)
  values (me, p_photo_id, p_kind, p_audience, nullif(trim(p_title), ''), nullif(trim(p_caption), ''), l) returning id into new_id;
  return new_id;
end $$;

create or replace function public.delete_post(p_post_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from posts where id = p_post_id and owner_id = auth.uid();
  if not found then raise exception 'POST_NOT_FOUND'; end if;
end $$;

-- p_owner 가 없으면 피드 (나 + 친구, feed 만). 있으면 그 사람 것 (feed · work 모두)
create or replace function public.list_posts(p_owner uuid default null, p_before timestamptz default null, p_limit int default 30)
returns table (
  id uuid, owner_id uuid, nickname text, friend_code text, photo_id uuid, width int, height int, kind text, audience text,
  title text, caption text, link text, created_at timestamptz, like_count int, liked boolean, comment_count int)
language sql stable security definer set search_path = public as $$
  select p.id, p.owner_id, pr.nickname, pr.friend_code, p.photo_id, ph.width, ph.height, p.kind, p.audience,
         p.title, p.caption, p.link, p.created_at,
         (select count(*)::int from post_likes l where l.post_id = p.id),
         exists (select 1 from post_likes l where l.post_id = p.id and l.user_id = auth.uid()),
         (select count(*)::int from post_comments c where c.post_id = p.id)
  from posts p
  join profiles pr on pr.id = p.owner_id
  join photos ph on ph.id = p.photo_id
  where (case when p_owner is null then p.kind = 'feed' and (p.owner_id = auth.uid() or are_friends(p.owner_id, auth.uid())) else p.owner_id = p_owner end)
    and can_see_post(p.owner_id, p.audience)
    and (p_before is null or p.created_at < p_before)
  order by p.created_at desc limit least(greatest(p_limit, 1), 100);
$$;

create or replace function public.profile_stats(p_user_id uuid)
returns table (posts int, friends int, meets int)
language sql stable security definer set search_path = public as $$
  select (select count(*)::int from posts p where p.owner_id = p_user_id and can_see_post(p.owner_id, p.audience)),
         (select count(*)::int from friendships where p_user_id in (requester_id, addressee_id) and status = 'accepted'),
         (select coalesce(sum(meet_count), 0)::int from friendships where p_user_id in (requester_id, addressee_id) and status = 'accepted')
  where auth.uid() is not null and not has_blocked(p_user_id, auth.uid());
$$;

-- 볼 수 있는 글인지 확인하고 주인을 돌려줌
create or replace function public.visible_post(p_post_id uuid)
returns uuid language plpgsql stable security definer set search_path = public as $$
declare o uuid;
begin
  select owner_id into o from posts where id = p_post_id and can_see_post(owner_id, audience);
  if o is null then raise exception 'POST_NOT_FOUND'; end if;
  return o;
end $$;

create or replace function public.like_post(p_post_id uuid, p_on boolean)
returns int language plpgsql security definer set search_path = public as $$
begin
  perform visible_post(p_post_id);
  if p_on then insert into post_likes (post_id, user_id) values (p_post_id, auth.uid()) on conflict do nothing;
  else delete from post_likes where post_id = p_post_id and user_id = auth.uid(); end if;
  return (select count(*)::int from post_likes where post_id = p_post_id);
end $$;

create or replace function public.list_post_comments(p_post_id uuid)
returns table (id uuid, user_id uuid, nickname text, body text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform visible_post(p_post_id);
  return query select c.id, c.user_id, p.nickname, c.body, c.created_at
    from post_comments c join profiles p on p.id = c.user_id
    where c.post_id = p_post_id and not has_blocked(c.user_id, auth.uid()) and not has_blocked(auth.uid(), c.user_id)
    order by c.created_at limit 200;
end $$;

create or replace function public.add_post_comment(p_post_id uuid, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid; b text := trim(p_body);
begin
  perform visible_post(p_post_id);
  if b is null or b = '' then raise exception 'COMMENT_REQUIRED'; end if;
  if char_length(b) > 200 then raise exception 'TEXT_TOO_LONG'; end if;
  if (select count(*) from post_comments where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 60 then raise exception 'POST_LIMIT'; end if;
  insert into post_comments (post_id, user_id, body) values (p_post_id, auth.uid(), b) returning id into new_id;
  return new_id;
end $$;

-- 쓴 사람 또는 글 주인
create or replace function public.delete_post_comment(p_comment_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from post_comments c where c.id = p_comment_id
    and (c.user_id = auth.uid() or exists (select 1 from posts p where p.id = c.post_id and p.owner_id = auth.uid()));
  if not found then raise exception 'COMMENT_NOT_FOUND'; end if;
end $$;

-- 신고 대상에 글 · 글 댓글 추가
alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check check (kind in ('user', 'photo', 'book_item', 'book_comment', 'post', 'post_comment'));

do $$
declare f text;
begin
  foreach f in array array['check_avatar_photo()', 'visible_post(uuid)', 'can_see_post(uuid, text, uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['set_avatar(uuid)', 'set_purpose(text)', 'save_friend_note(uuid, text, text, uuid)', 'my_people()',
    'create_post(uuid, text, text, text, text, text)', 'delete_post(uuid)', 'list_posts(uuid, timestamptz, int)', 'profile_stats(uuid)',
    'like_post(uuid, boolean)', 'list_post_comments(uuid)', 'add_post_comment(uuid, text)', 'delete_post_comment(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
