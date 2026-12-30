-- =============================================================
--  바인더에 끼운 스티커사진 · 증명사진 (포카 · 학생증 · 영수증은 만들면 저절로 들어감)
--  20261224010000_photo_replace.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
create table if not exists public.binder_photos (
  user_id  uuid not null references auth.users(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, photo_id)
);
alter table public.binder_photos enable row level security;
drop policy if exists "binder_photos_read" on public.binder_photos;
create policy "binder_photos_read" on public.binder_photos for select to authenticated using (user_id = auth.uid());
revoke all on public.binder_photos from anon, authenticated;
grant select on public.binder_photos to authenticated;

-- 내가 찍었거나 같이 찍힌 사진만
create or replace function public.put_in_binder(p_photo_id uuid, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not p_on then
    delete from binder_photos where user_id = me and photo_id = p_photo_id;
    return;
  end if;
  if not exists (select 1 from photos where id = p_photo_id and owner_id = me)
     and not exists (select 1 from photo_people where photo_id = p_photo_id and user_id = me) then
    raise exception 'PHOTO_NOT_FOUND';
  end if;
  insert into binder_photos (user_id, photo_id) values (me, p_photo_id) on conflict do nothing;
end $$;
revoke execute on function public.put_in_binder(uuid, boolean) from public, anon;
grant execute on function public.put_in_binder(uuid, boolean) to authenticated;
