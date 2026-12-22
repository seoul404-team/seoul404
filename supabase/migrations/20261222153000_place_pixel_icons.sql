-- Figma 3691:60383. 작은 64×64 무손실 WebP를 원본 노드별로 관리한다.
-- 추가/근처 여행지의 미연결 에셋은 places에 새 행을 만들지 않는다.
begin;
create table if not exists public.place_pixel_icons (
  source_node text primary key check (source_node ~ '^[0-9]+:[0-9]+$'),
  place_id text references public.places(id) on delete set null,
  label text not null,
  locked boolean not null,
  filename text not null unique check (filename ~ '^[a-z0-9-]+[.]webp$'),
  webp bytea not null check (
    octet_length(webp) between 12 and 65536
    and substring(webp from 1 for 4) = 'RIFF'::bytea
    and substring(webp from 9 for 4) = 'WEBP'::bytea
  ),
  unique(place_id, locked)
);
alter table public.place_pixel_icons enable row level security;
revoke all on public.place_pixel_icons from public, anon, authenticated;
grant select (place_id, locked, filename, webp) on public.place_pixel_icons to anon, authenticated;
grant select, insert, update, delete on public.place_pixel_icons to service_role;
create policy "Read linked place icons" on public.place_pixel_icons
  for select to anon, authenticated using (place_id is not null);
commit;
