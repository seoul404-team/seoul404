-- 2026-12-21: SQL Editor에서 직접 적용. CSV의 실제 네이버 단축 링크를 보존.
begin;
alter table public.places drop constraint places_map_url_check;
alter table public.places add constraint places_map_url_check
  check (map_url like 'https://map.naver.com/%' or map_url like 'https://naver.me/%');
commit;
