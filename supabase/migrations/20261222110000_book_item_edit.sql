-- 팸 스티커북: 내가 붙인 메모 · 폴더의 글, 사진 필터, 영수증 모양을 고치기
--   20261222040000_fam_book.sql 다음에 실행. 여러 번 실행해도 안전.

create or replace function public.edit_book_item(p_item_id uuid, p_payload jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare k text;
begin
  select i.kind into k from fam_book_items i
  where i.id = p_item_id and i.author_id = auth.uid() and is_fam_member(i.fam_id, auth.uid());
  if k is null then raise exception 'BOOK_ITEM_NOT_FOUND'; end if;
  if k = 'text' and char_length(coalesce(p_payload->>'text', '')) not between 1 and 100 then raise exception 'TEXT_TOO_LONG'; end if;
  update fam_book_items set payload = coalesce(p_payload, '{}') where id = p_item_id;
end $$;

revoke execute on function public.edit_book_item(uuid, jsonb) from public, anon;
grant execute on function public.edit_book_item(uuid, jsonb) to authenticated;
