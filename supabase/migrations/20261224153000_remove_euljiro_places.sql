-- 사용자 목록에서 제외한 을지로 31·35번 장소와 연결된 카탈로그 데이터를 제거한다.
begin;

do $verify$
begin
  if exists (
    select 1 from public.places p
    where (p.id = 'euljiro-31' and p.name <> '산림동 골목')
       or (p.id = 'euljiro-35' and p.name <> '산동교자')
  ) or exists (
    select 1 from seoul404_v52.games g
    where g.card_place_id in (
      md5('seoul404:v52:place:euljiro-31')::uuid,
      md5('seoul404:v52:place:euljiro-35')::uuid
    )
  ) then
    raise exception 'Unexpected Euljiro retirement target or game reward';
  end if;
end $verify$;

delete from public.place_pixel_icons where place_id in ('euljiro-31', 'euljiro-35');
-- place_images의 두 장소 메타데이터는 places 외래 키를 따라 제거된다.
delete from public.places where id in ('euljiro-31', 'euljiro-35');

delete from seoul404_v52.course_places
where place_id in (md5('seoul404:v52:place:euljiro-31')::uuid, md5('seoul404:v52:place:euljiro-35')::uuid);

delete from seoul404_v52.place_guides
where place_id in (md5('seoul404:v52:place:euljiro-31')::uuid, md5('seoul404:v52:place:euljiro-35')::uuid);

delete from seoul404_v52.content_tags
where content_id in (md5('seoul404:v52:place:euljiro-31')::uuid, md5('seoul404:v52:place:euljiro-35')::uuid);

delete from seoul404_v52.places
where content_id in (md5('seoul404:v52:place:euljiro-31')::uuid, md5('seoul404:v52:place:euljiro-35')::uuid);

delete from seoul404_v52.contents
where kind = 'place' and id in (md5('seoul404:v52:place:euljiro-31')::uuid, md5('seoul404:v52:place:euljiro-35')::uuid);

commit;
