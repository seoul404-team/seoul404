-- Figma 3916:32187. 남산의 개방 조건, 보상, 중복 필터만 변경한다.
begin;
set local lock_timeout = '4s';

do $check$
begin
  if (select count(*) from public.places p
      join seoul404_v52.places v on v.content_id = md5('seoul404:v52:place:' || p.id)::uuid
      where p.area_id = 'namsan' and v.area_id = p.area_id
        and p.unlock_game_code is not distinct from v.unlock_game_id
        and (p.id, p.name, coalesce(p.unlock_game_code, '')) in (
          ('books','고요서사','1-4'), ('books','고요서사',''),
          ('cliff','클리프 서울',''), ('cliff','클리프 서울','1-4'),
          ('ilmi','일미집','1-1'), ('jamdubong','잠두봉 포토아일랜드','1-1')
        )) <> 4 then
    raise exception 'Check Namsan mappings before applying';
  end if;
end $check$;

update public.places p
set unlock_game_code = t.game, lock_hint = t.hint
from (values
  ('books', null, null),
  ('cliff', '1-4', '남산 언덕에서 즐기는 전망과 브런치'),
  ('ilmi', '1-1', '통감자와 등뼈를 푹 끓인 감자탕'),
  ('jamdubong', '1-1', '나무 사이로 도심이 열리는 전망대')
) t(id, game, hint)
where p.id = t.id and p.area_id = 'namsan';

update seoul404_v52.places v
set visibility = case when p.unlock_game_code is null then 'famous' else 'hidden' end,
    unlock_game_id = p.unlock_game_code,
    hint_i18n = case when p.lock_hint is not null then jsonb_build_object('ko',p.lock_hint) end,
    area_hint_i18n = case when p.lock_hint is not null then jsonb_build_object('ko','남산') end
from public.places p
where v.content_id = md5('seoul404:v52:place:' || p.id)::uuid
  and p.area_id = 'namsan' and v.area_id = p.area_id
  and p.id in ('books','cliff','ilmi','jamdubong');

update seoul404_v52.games
set card_place_id = md5('seoul404:v52:place:jamdubong')::uuid
where area_id = 'namsan' and id = '1-1' and card_place_id is null;

insert into seoul404_v52.terms (scope, code, label_i18n, sort_order)
select 'tag', code, label_i18n, sort_order from seoul404_v52.terms
where scope = 'place' and code in ('먹거리','볼거리','산책','카페/바')
on conflict (scope,code) do nothing;

insert into seoul404_v52.content_tags (content_id,tag_code)
select c.id, c.category_code
from seoul404_v52.contents c join seoul404_v52.places v on v.content_id = c.id
where v.area_id = 'namsan'
union all
select md5('seoul404:v52:place:' || t.id)::uuid, t.tag
from (values
  ('market-shinheung','먹거리'), ('bakery','먹거리'),
  ('piknic','볼거리'), ('huam-art','볼거리'), ('dasan','볼거리'),
  ('hanok','산책'), ('cable','산책'), ('stair','산책'), ('jamdubong','산책')
) t(id, tag)
on conflict (content_id,tag_code) do nothing;

-- 좌표와 개인 기록을 포함하지 않는 남산 필터 및 개방 조건.
create or replace function public.seoul404_discovery_rules()
returns table(id text, tags text[], min_stars integer)
language sql stable security definer set search_path = ''
as $rules$
  select p.id, array_agg(t.tag_code order by t.tag_code),
         case when p.id = 'ilmi' and v.unlock_game_id = '1-1' then 3 else 1 end
  from public.places p
  join seoul404_v52.places v on v.content_id = md5('seoul404:v52:place:' || p.id)::uuid
  join seoul404_v52.content_tags t on t.content_id = v.content_id
  join seoul404_v52.contents c on c.id = v.content_id
  where p.area_id = 'namsan' and v.area_id = p.area_id and c.published_at <= now()
    and p.unlock_game_code is not distinct from v.unlock_game_id
    and t.tag_code in ('먹거리','볼거리','산책','카페/바')
  group by p.id, v.unlock_game_id
$rules$;
revoke all on function public.seoul404_discovery_rules() from public, anon, authenticated;
grant execute on function public.seoul404_discovery_rules() to anon, authenticated;

create or replace function public.seoul404_map_points()
returns table(id text, lat numeric, lng numeric)
language sql stable security definer set search_path = ''
as $map$
  select p.id, v.lat, v.lng
  from public.places p
  join seoul404_v52.places v on v.content_id = md5('seoul404:v52:place:' || p.id)::uuid
  join seoul404_v52.contents c on c.id = v.content_id
  left join public.seoul404_discovery_rules() d on d.id = p.id
  where c.published_at <= now() and p.area_id = v.area_id
    and p.unlock_game_code is not distinct from v.unlock_game_id
    and (v.visibility = 'famous' or exists (
      select 1 from seoul404_v52.game_runs r
      where r.user_id = (select auth.uid()) and r.game_id = v.unlock_game_id
        and r.stars >= case when p.area_id = 'namsan' then d.min_stars else 1 end
    ))
  order by p.area_id, p.sort_order
$map$;

do $verify$
begin
  if (select count(*) from public.places where area_id = 'namsan' and unlock_game_code is null) <> 23
    or (select count(*) from public.seoul404_discovery_rules()) <> 29
    or (select sum(cardinality(tags)) from public.seoul404_discovery_rules()) <> 38
    or not exists (select 1 from public.seoul404_discovery_rules() where id = 'ilmi' and min_stars = 3)
    or not exists (select 1 from seoul404_v52.games where id = '1-1' and card_place_id = md5('seoul404:v52:place:jamdubong')::uuid)
    or not exists (select 1 from public.place_pixel_icons where place_id = 'cliff' and locked and filename = 'cliff-locked.webp')
    or (select count(*) from public.seoul404_map_points()) <> 115
    or not exists (select 1 from public.seoul404_map_points() where id = 'books')
    or exists (select 1 from public.seoul404_map_points() where id = 'cliff')
  then raise exception 'Namsan guest checks failed'; end if;
end $verify$;

commit;

select count(*) as namsan, count(*) filter (where p.unlock_game_code is null) as open_places,
       sum(cardinality(d.tags)) as tags, max(d.min_stars) as max_stars,
       (select count(*) from public.seoul404_map_points()) as guest_points
from public.seoul404_discovery_rules() d join public.places p on p.id = d.id;
