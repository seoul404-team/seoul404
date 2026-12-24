-- 게임 번호를 화면 순서(16게임)와 맞춘다. 숨은 명소가 가리키는 번호만 바꾼다.
-- 이전 1-4 → 5-1 해방촌 108계단, 5-1 → 5-2 달고나, 5-2 → 5-3 을지로 야장 먹방, 5-3 → 5-4 소원 동전
-- 장소마다 최종 번호를 적으므로 다시 실행해도 번호가 밀리지 않는다.
-- 먼저 seoul404_v52.games의 번호와, 그 번호를 참조하는 game_runs 등을 같은 기준으로 바꿔야 한다. 맞지 않으면 아래 검사에서 멈춘다.
begin;
set local lock_timeout = '4s';

create temporary table place_codes (id text primary key, area text not null, game text not null) on commit drop;
insert into place_codes values
  ('cliff', 'namsan', '5-1'),
  ('euljiro-32', 'euljiro', '5-2'), ('euljiro-33', 'euljiro', '5-2'), ('euljiro-34', 'euljiro', '5-2'),
  ('euljiro-28', 'euljiro', '5-4'), ('euljiro-29', 'euljiro', '5-4'), ('euljiro-30', 'euljiro', '5-4');

do $check$
begin
  if (select count(*) from public.places p join place_codes t on t.id = p.id and t.area = p.area_id
      where p.unlock_game_code is not null) <> 7 then
    raise exception 'Check hidden places before applying';
  end if;
  if not exists (select 1 from seoul404_v52.games where id = '5-4')
    or exists (select 1 from seoul404_v52.games where id in ('1-4', 'bonus-1', 'bonus-2')) then
    raise exception 'Renumber seoul404_v52.games first';
  end if;
end $check$;

update public.places p set unlock_game_code = t.game
from place_codes t where p.id = t.id;

update seoul404_v52.places v set unlock_game_id = t.game
from place_codes t where v.content_id = md5('seoul404:v52:place:' || t.id)::uuid;

do $verify$
begin
  if exists (select 1 from public.places where unlock_game_code = '1-4')
    or exists (
      select 1 from public.places p
      join seoul404_v52.places v on v.content_id = md5('seoul404:v52:place:' || p.id)::uuid
      join place_codes t on t.id = p.id
      where p.unlock_game_code is distinct from v.unlock_game_id
    )
    or not exists (select 1 from public.seoul404_discovery_rules() where id = 'cliff')
    or exists (select 1 from public.seoul404_map_points() where id = 'cliff')
  then raise exception 'Game code checks failed'; end if;
end $verify$;

commit;
