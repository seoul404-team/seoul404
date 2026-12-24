-- place-images는 웹 전송본을 유지하고 원본은 서버 전용 버킷에 보관한다.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('place-image-originals', 'place-image-originals', false, 52428800,
  array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;

alter table public.place_images
  add column original_path text,
  add constraint place_images_original_path check (
    original_path is null or (
      left(original_path, length(object_path) + 1) = object_path || '/' and
      original_path ~ '^[a-z0-9/-]+[.]webp/[0-9a-f]{64}[.](jpg|png|webp|avif)$'
    )
  );
comment on column public.place_images.original_path is '서버 전용 place-image-originals 버킷 내 원본 경로.';
commit;
