-- =============================================================
--  피드 글: 글만 올리기 · 사진 여러 장(10장까지) · #태그 · 올린 글 고치기
--  posts.photo_id 하나 -> post_photos 여러 줄로 옮김. 이미 올린 글은 그대로 보임
--  * 글에 붙은 사진을 앨범에서 모두 지우면 글도 지워짐 (예전과 같음)
-- =============================================================

create table if not exists public.post_photos (
  post_id  uuid not null references public.posts(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  pos      int  not null check (pos between 0 and 9),
  primary key (post_id, photo_id)
);
create index if not exists post_photos_photo_idx on public.post_photos(photo_id);
alter table public.post_photos enable row level security;
revoke all on public.post_photos from anon, authenticated;

alter table public.posts add column if not exists tags text[] not null default '{}';
create index if not exists posts_tags_idx on public.posts using gin (tags);
alter table public.posts drop constraint if exists posts_caption_check;
alter table public.posts add constraint posts_caption_check check (char_length(caption) <= 1000);

-- #태그: 띄어쓰기나 문장 부호 앞까지, 소문자로. 겹치면 한 번만
create or replace function public.post_tags(p_caption text)
returns text[] language sql immutable set search_path = public as $$
  select coalesce(array_agg(distinct t), '{}') from (
    select lower((regexp_matches(coalesce(p_caption, ''), '#([^\s#.,!?()"'':;/]{1,30})', 'g'))[1]) t limit 30) x;
$$;

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'posts' and column_name = 'photo_id') then
    insert into public.post_photos (post_id, photo_id, pos) select id, photo_id, 0 from public.posts on conflict do nothing;
    alter table public.posts drop column photo_id;
  end if;
end $$;
update public.posts set tags = public.post_tags(caption) where caption like '%#%';

create or replace function public.drop_empty_post()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from post_photos where post_id = old.post_id) then delete from posts where id = old.post_id; end if;
  return null;
end $$;
drop trigger if exists post_photos_gone on public.post_photos;
create trigger post_photos_gone after delete on public.post_photos for each row execute function public.drop_empty_post();

create or replace function public.can_read_photo(p_photo_id uuid, p_viewer uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from photos where id = p_photo_id and owner_id = p_viewer)
      or exists (select 1 from photo_people where photo_id = p_photo_id and user_id = p_viewer)
      or (p_viewer is not null and exists (select 1 from profiles where p_photo_id in (card_photo_id, avatar_photo_id) and not has_blocked(id, p_viewer)))
      or exists (select 1 from fam_book_items i join fam_members m on m.fam_id = i.fam_id
                 where i.photo_id = p_photo_id and m.user_id = p_viewer)
      or exists (select 1 from post_photos pp join posts p on p.id = pp.post_id where pp.photo_id = p_photo_id and can_see_post(p.owner_id, p.audience, p_viewer));
$$;

drop function if exists public.create_post(uuid, text, text, text, text, text);
create or replace function public.create_post(
  p_photo_ids uuid[], p_kind text, p_audience text, p_title text default null, p_caption text default null, p_link text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); new_id uuid; l text := nullif(trim(p_link), ''); cap text := nullif(trim(p_caption), ''); ids uuid[] := coalesce(p_photo_ids, '{}'); n int := coalesce(cardinality(p_photo_ids), 0);
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if n > 10 then raise exception 'POST_TOO_MANY_PHOTOS'; end if;
  if n = 0 and (cap is null or p_kind = 'work') then raise exception 'POST_EMPTY'; end if;
  if (select count(*) from photos where id = any(ids) and owner_id = me) <> n then raise exception 'PHOTO_NOT_FOUND'; end if;
  -- 친구 얼굴이 나온 사진과 다이어리는 모르는 사람에게까지 열지 않음. 여러 장 중 하나라도 있으면
  if p_audience = 'everyone' and (exists (select 1 from photo_people where photo_id = any(ids))
      or exists (select 1 from photos where id = any(ids) and kind = 'diary')) then raise exception 'POST_FRIENDS_ONLY'; end if;
  if char_length(trim(p_title)) > 40 or char_length(cap) > 1000 or char_length(l) > 200 then raise exception 'TEXT_TOO_LONG'; end if;
  if l is not null and l !~* '^https?://' then raise exception 'INVALID_URL'; end if;
  if (select count(*) from posts where owner_id = me and created_at > now() - interval '1 day') >= 50 then raise exception 'POST_LIMIT'; end if;
  insert into posts (owner_id, kind, audience, title, caption, link, tags)
  values (me, p_kind, p_audience, nullif(trim(p_title), ''), cap, l, post_tags(cap)) returning id into new_id;
  insert into post_photos (post_id, photo_id, pos) select new_id, x, (i - 1)::int from unnest(ids) with ordinality u(x, i);
  return new_id;
end $$;

-- 내 글의 글만 고침. 사진 없는 글은 비울 수 없음
create or replace function public.update_post_caption(p_post_id uuid, p_caption text)
returns void language plpgsql security definer set search_path = public as $$
declare cap text := nullif(trim(p_caption), '');
begin
  if not exists (select 1 from posts where id = p_post_id and owner_id = auth.uid()) then raise exception 'POST_NOT_FOUND'; end if;
  if char_length(cap) > 1000 then raise exception 'TEXT_TOO_LONG'; end if;
  if cap is null and not exists (select 1 from post_photos where post_id = p_post_id) then raise exception 'POST_EMPTY'; end if;
  update posts set caption = cap, tags = post_tags(cap) where id = p_post_id;
end $$;

drop function if exists public.list_posts(uuid, timestamptz, int);
create or replace function public.list_posts(p_owner uuid default null, p_before timestamptz default null, p_limit int default 30, p_tag text default null)
returns table (
  id uuid, owner_id uuid, nickname text, friend_code text, photos jsonb, kind text, audience text,
  title text, caption text, link text, created_at timestamptz, like_count int, liked boolean, comment_count int)
language sql stable security definer set search_path = public as $$
  select p.id, p.owner_id, pr.nickname, pr.friend_code,
         coalesce((select jsonb_agg(jsonb_build_object('id', ph.id, 'width', ph.width, 'height', ph.height) order by pp.pos)
                   from post_photos pp join photos ph on ph.id = pp.photo_id where pp.post_id = p.id), '[]'::jsonb),
         p.kind, p.audience, p.title, p.caption, p.link, p.created_at,
         (select count(*)::int from post_likes l where l.post_id = p.id),
         exists (select 1 from post_likes l where l.post_id = p.id and l.user_id = auth.uid()),
         (select count(*)::int from post_comments c where c.post_id = p.id)
  from posts p
  join profiles pr on pr.id = p.owner_id
  where (case when p_owner is null then p.kind = 'feed' and (p.owner_id = auth.uid() or are_friends(p.owner_id, auth.uid())) else p.owner_id = p_owner end)
    and can_see_post(p.owner_id, p.audience)
    and (p_before is null or p.created_at < p_before)
    and (p_tag is null or p.tags @> array[lower(p_tag)])
  order by p.created_at desc limit least(greatest(p_limit, 1), 100);
$$;

do $$
declare f text;
begin
  foreach f in array array['post_tags(text)', 'drop_empty_post()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['create_post(uuid[], text, text, text, text, text)', 'update_post_caption(uuid, text)', 'list_posts(uuid, timestamptz, int, text)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
