-- =============================================================
--  차단 · 신고 · 계정 삭제
--
--  차단하면
--    - 친구 관계가 끊기고, 서로 다시 친구 요청 · 맞대기로 친구가 될 수 없음 (상대에게 알리지 않음)
--    - 차단당한 사람은 내 프로필 · 명함을 볼 수 없고, 내가 찍은 사진에서 빠짐. 상대가 찍은 사진은 내 앨범에서 숨김
--    - 같은 팸에 있으면 긴급 알림은 그대로 감 (안전이 먼저). 싫으면 팸을 나가면 됨
--  신고는 넣을 수만 있고 아무도 못 읽음. 운영자가 Supabase 대시보드(service_role)에서 확인
--  20261222040000_fam_book.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
create table if not exists public.blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists blocks_blocked_idx on public.blocks(blocked_id);
alter table public.blocks enable row level security;
revoke all on public.blocks from anon, authenticated;

create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  target_id   uuid references auth.users(id) on delete set null,
  kind        text not null check (kind in ('user', 'photo', 'book_item', 'book_comment')),
  content_id  uuid,
  reason      text not null check (reason in ('sexual', 'bullying', 'impersonation', 'privacy', 'spam', 'other')),
  detail      text check (char_length(detail) <= 500),
  status      text not null default 'open' check (status in ('open', 'done')),
  created_at  timestamptz not null default now()
);
create index if not exists reports_open_idx on public.reports(created_at) where status = 'open';
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;

create or replace function public.has_blocked(p_blocker uuid, p_blocked uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where blocker_id = p_blocker and blocked_id = p_blocked);
$$;
-- 정책 안에서 쓰는 형태: 이 사람이 나를 차단했는지만 알려 줌 (남들끼리의 차단은 알 수 없게)
create or replace function public.blocked_me(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where blocker_id = p_user and blocked_id = auth.uid());
$$;

drop policy if exists "profiles_read_all" on public.profiles;
create policy "profiles_read_all" on public.profiles for select to authenticated using (not public.blocked_me(id));

create or replace function public.can_read_photo(p_photo_id uuid, p_viewer uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from photos where id = p_photo_id and owner_id = p_viewer)
      or exists (select 1 from photo_people where photo_id = p_photo_id and user_id = p_viewer)
      or (p_viewer is not null and exists (select 1 from profiles where card_photo_id = p_photo_id and not has_blocked(id, p_viewer)))
      or exists (select 1 from fam_book_items i join fam_members m on m.fam_id = i.fam_id
                 where i.photo_id = p_photo_id and m.user_id = p_viewer);
$$;

-- 어떤 길(번호 · 검색 · NFC · 키링)로든 차단한 사이에 친구 관계가 생기지 않게
create or replace function public.check_friendship_block()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if has_blocked(new.requester_id, new.addressee_id) or has_blocked(new.addressee_id, new.requester_id) then
    if new.source = 'keyring' then return null; end if; -- 키링 보고는 에러 없이 조용히 넘어감
    raise exception 'FRIEND_CODE_NOT_FOUND'; -- 차단했다는 사실을 알려 주지 않음
  end if;
  return new;
end $$;
drop trigger if exists friendships_check_block on public.friendships;
create trigger friendships_check_block before insert on public.friendships
  for each row execute function public.check_friendship_block();

create or replace function public.block_user(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_user_id = me then raise exception 'CANNOT_ADD_SELF'; end if;
  insert into blocks (blocker_id, blocked_id) values (me, p_user_id) on conflict do nothing;
  delete from friendships where least(requester_id, addressee_id) = least(me, p_user_id)
                            and greatest(requester_id, addressee_id) = greatest(me, p_user_id);
  delete from photo_people pp using photos p where pp.photo_id = p.id and p.owner_id = me and pp.user_id = p_user_id;
  update photo_people pp set hidden = true from photos p where pp.photo_id = p.id and p.owner_id = p_user_id and pp.user_id = me;
end $$;

create or replace function public.unblock_user(p_user_id uuid)
returns void language sql security definer set search_path = public as $$
  delete from blocks where blocker_id = auth.uid() and blocked_id = p_user_id;
$$;

create or replace function public.my_blocks()
returns table (user_id uuid, nickname text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.blocked_id, p.nickname, b.created_at from blocks b join profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid() order by b.created_at desc;
$$;

create or replace function public.report_content(p_kind text, p_target_id uuid, p_content_id uuid, p_reason text, p_detail text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if (select count(*) from reports where reporter_id = auth.uid() and created_at > now() - interval '1 day') >= 30 then
    raise exception 'REPORT_LIMIT';
  end if;
  insert into reports (reporter_id, target_id, kind, content_id, reason, detail)
  values (auth.uid(), p_target_id, p_kind, p_content_id, p_reason, nullif(trim(p_detail), ''));
end $$;

-- -------------------------------------------------------------
-- 계정 삭제 (앱스토어 필수). 되돌릴 수 없음
--   auth.users 를 지우면 on delete cascade 로 걸음 · 친구 · 알림 · 기기 · 사진 기록이 모두 지워짐
--   내가 방장인 팸은 먼저 leave_fam() 으로 다음 멤버에게 넘김 (안 그러면 팸이 통째로 지워짐)
--   Storage 파일은 웹이 이 함수를 부르기 전에 지움
-- -------------------------------------------------------------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); f uuid;
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  for f in select fam_id from fam_members where user_id = me loop
    perform leave_fam(f);
  end loop;
  delete from auth.users where id = me;
end $$;

do $$
declare f text;
begin
  foreach f in array array['has_blocked(uuid, uuid)', 'check_friendship_block()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['blocked_me(uuid)', 'block_user(uuid)', 'unblock_user(uuid)', 'my_blocks()',
    'report_content(text, uuid, uuid, text, text)', 'delete_my_account()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
