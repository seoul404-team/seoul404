-- 장소 사진은 원본 장소 카탈로그와 수명 주기가 다르므로 별도 1:1 관계로 관리한다.
-- 이미지 공개 및 일반 클라이언트 조회 권한은 프론트 연동 시 별도로 결정한다.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('place-images', 'place-images', false, 10485760, array['image/webp'])
on conflict (id) do nothing;

create table public.place_images (
  place_id text primary key references public.places(id) on delete cascade,
  object_path text not null unique check (object_path = place_id || '.webp'),
  source_url text not null check (source_url ~ '^https?://'),
  width_px integer not null check (width_px > 0),
  height_px integer not null check (height_px > 0),
  byte_size integer not null check (byte_size between 1 and 10485760),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$')
);
comment on table public.place_images is '장소별 대표 사진. 파일은 비공개 place-images Storage 버킷에 보관.';
comment on column public.place_images.object_path is 'place-images 버킷 내 상대 경로. 영구 공개 URL 및 임시 서명 URL을 저장하지 않음.';
comment on column public.place_images.source_url is 'Figma 원본에 기재된 사진 출처. 출처 기록만으로 이용 허락이 확인되지는 않음.';

alter table public.place_images enable row level security;
revoke all on public.place_images from public, anon, authenticated;
grant select, insert, update, delete on public.place_images to service_role;

commit;
