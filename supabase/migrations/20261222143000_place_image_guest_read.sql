-- 사진 파일은 비공개 버킷에 유지하며, 게스트와 인증 사용자에게 등록된 장소 사진의 읽기만 허용한다.
begin;
grant select (place_id, object_path) on public.place_images to anon, authenticated;
create policy "Place image paths readable" on public.place_images
  for select to anon, authenticated using (true);
create policy "Registered place images readable" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'place-images'
    and exists (
      select 1 from public.place_images pi where pi.object_path = storage.objects.name
    )
  );
commit;
