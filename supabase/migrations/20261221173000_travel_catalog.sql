-- 장소 마스터 데이터. 실제 회원·게임 기록 스키마와 독립적으로 도입.
-- 2026-12-21: 운영 Supabase SQL Editor에서 직접 적용. CLI 마이그레이션 이력에는 아직 등록하지 않음.
begin;
create table public.areas (
  id text primary key,
  name text not null unique,
  sort_order integer not null unique check (sort_order > 0)
);
create table public.places (
  id text primary key,
  area_id text not null references public.areas(id),
  sort_order integer not null check (sort_order > 0),
  name text not null,
  kind text not null,
  opening_hours text not null,
  directions text not null,
  representative_price text not null,
  summary text not null,
  reason text not null,
  tip text not null,
  lock_hint text,
  unlock_game_code text,
  map_url text not null check (map_url like 'https://map.naver.com/%'),
  unique (area_id, sort_order),
  unique (area_id, name),
  check ((lock_hint is null) = (unlock_game_code is null)),
  check (unlock_game_code is null or unlock_game_code ~ '^[1-5]-[1-4]$')
);
alter table public.areas enable row level security;
alter table public.places enable row level security;
revoke all on public.areas, public.places from public, anon, authenticated;
grant select on public.areas, public.places to anon, authenticated;
create policy "Read area catalogue" on public.areas for select to anon, authenticated using (true);
create policy "Read place catalogue" on public.places for select to anon, authenticated using (true);
insert into public.areas (id,name,sort_order) values
('namsan','남산',1),('mangwon','망원동',2),('gangnam','강남',3),('seongsu','성수',4),('euljiro','을지로',5);
commit;
