-- 화면 이름을 "팸"에서 "그룹"으로 바꿈. 표와 함수 이름(fam)은 그대로 두고 알림 문구만 새로 씀. 여러 번 실행해도 됨
create or replace function public.notify_fam_member()
returns trigger language plpgsql security definer set search_path = public as $$
declare f fams;
begin
  if new.user_id = auth.uid() then return null; end if; -- 내가 코드로 들어간 것은 알릴 필요 없음
  select * into f from fams where id = new.fam_id;
  perform enqueue_push(new.user_id, 'fam', f.name, '새 그룹에 들어왔어요. 넘어지면 서로 알려 줘요', '/fam/' || f.id, 'fam:' || f.id);
  return null;
exception when others then
  raise warning 'notify_fam_member: %', sqlerrm;
  return null;
end $$;
