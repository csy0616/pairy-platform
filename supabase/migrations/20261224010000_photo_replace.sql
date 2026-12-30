-- 이어서 꾸민 사진으로 바꾸기: 내 폴더의 파일을 덮어쓸 수 있게 함. 여러 번 실행해도 됨
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'objects') then
    execute 'drop policy if exists "photos_storage_update" on storage.objects';
    execute 'create policy "photos_storage_update" on storage.objects for update to authenticated using (
      bucket_id = ''photos'' and (storage.foldername(name))[1] = auth.uid()::text) with check (
      bucket_id = ''photos'' and (storage.foldername(name))[1] = auth.uid()::text)';
  end if;
end $$;
