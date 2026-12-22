-- =============================================================
--  다이어리 배경으로 내 사진 쓰기: paper 에 'photo:<사진 id>' (42자)를 넣을 수 있게 길이만 늘림
--    사진을 볼 수 있는지는 전과 같이 photos 권한이 판단
--  20261222080000_diary.sql 다음에 실행. 여러 번 실행해도 안전.
-- =============================================================
alter table public.diary_pages drop constraint if exists diary_pages_paper_check;
alter table public.diary_pages add constraint diary_pages_paper_check check (char_length(paper) <= 60);
alter table public.diary_pages alter column paper set default 'white';
