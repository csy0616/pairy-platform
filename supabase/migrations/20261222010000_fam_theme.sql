-- =============================================================
--  팸 테마: 방장이 고른 테마로 팸 화면을 같이 보기
--    null = 각자 자기 테마로 보기 (기본)
--    보는 사람이 "팸 화면은 팸 테마로 보기"를 끄면 자기 테마로 보임 (웹에서 처리)
--  20261222000000_fam_update.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
alter table public.fams add column if not exists theme text;
alter table public.fams drop constraint if exists fams_theme_check;
alter table public.fams add constraint fams_theme_check check (theme in ('clean', 'dream', 'fairy', 'gyaru', 'mono'));

create or replace function public.set_fam_theme(p_fam_id uuid, p_theme text)
returns public.fams
language plpgsql security definer set search_path = public as $$
declare f fams;
begin
  if p_theme is not null and p_theme not in ('clean', 'dream', 'fairy', 'gyaru', 'mono') then
    raise exception 'INVALID_THEME';
  end if;
  update fams set theme = p_theme where id = p_fam_id and owner_id = auth.uid() returning * into f;
  if not found then raise exception 'NOT_FAM_OWNER'; end if;
  return f;
end $$;
revoke execute on function public.set_fam_theme(uuid, text) from public, anon;
grant execute on function public.set_fam_theme(uuid, text) to authenticated;
