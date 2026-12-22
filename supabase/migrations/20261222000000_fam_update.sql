-- =============================================================
--  팸 설정: 이름 · 색 · 최대 인원 (방장만)
--
--  지금까지는 방장이 fams 를 직접 UPDATE 할 수 있어서, 인원을 지금 멤버 수보다 적게 저장하는 것도 막지 못했음
--  -> 직접 UPDATE 를 막고 update_fam() 으로만 바꾸게 함
--  여러 번 실행해도 안전.
-- =============================================================

create or replace function public.update_fam(
  p_fam_id uuid, p_name text default null, p_color text default null, p_max_members int default null)
returns public.fams
language plpgsql security definer set search_path = public as $$
declare f fams; n int;
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  -- for update: 인원을 줄이는 동안 새 멤버가 들어와도 숫자가 어긋나지 않게 팸 줄을 잠금
  select * into f from fams where id = p_fam_id for update;
  if not found or f.owner_id <> auth.uid() then raise exception 'NOT_FAM_OWNER'; end if;

  if p_name is not null then
    if length(trim(p_name)) = 0 then raise exception 'FAM_NAME_REQUIRED'; end if;
    if char_length(trim(p_name)) > 20 then raise exception 'TEXT_TOO_LONG'; end if;
    f.name := trim(p_name);
  end if;
  if p_color is not null then
    if p_color not in ('purple', 'teal', 'coral', 'periwinkle') then raise exception 'INVALID_FAM_COLOR'; end if;
    f.color := p_color;
  end if;
  if p_max_members is not null then
    if p_max_members not between 2 and 30 then raise exception 'INVALID_FAM_SIZE'; end if;
    select count(*) into n from fam_members where fam_id = f.id;
    if p_max_members < n then raise exception 'FAM_SIZE_BELOW_MEMBERS'; end if;
    f.max_members := p_max_members;
  end if;

  update fams set name = f.name, color = f.color, max_members = f.max_members where id = f.id returning * into f;
  return f;
end $$;

revoke execute on function public.update_fam(uuid, text, text, int) from public, anon;
grant execute on function public.update_fam(uuid, text, text, int) to authenticated;

-- 직접 수정 막기 (읽기는 그대로)
revoke update on public.fams from anon, authenticated;
revoke update (name, color, max_members) on public.fams from anon, authenticated;
drop policy if exists "fams_update_owner" on public.fams;
