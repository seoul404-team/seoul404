-- 기존 대표 사진은 순서 0과 기존 Storage 경로를 그대로 사용한다.
begin;
alter table public.place_images
  add column sort_order integer not null default 0,
  drop constraint place_images_pkey,
  drop constraint place_images_check,
  add primary key (place_id, sort_order),
  add constraint place_images_gallery_path check (
    (sort_order = 0 and object_path = place_id || '.webp') or
    (sort_order > 0 and split_part(object_path, '/', 1) = place_id
      and object_path ~ '^[a-z0-9-]+/[a-z0-9-]+[.]webp$')
  );
comment on table public.place_images is '장소별 대표 및 추가 실사와 Storage 경로.';
grant select (sort_order) on public.place_images to anon, authenticated;
commit;
