-- 2026-12-31 운영 SQL Editor에서 적용한 일회성 변경 기록. 운영 DB에서 재실행하지 않는다.
-- 당시 대상 경로 및 공개 수와 다르면 전체 변경을 취소한다. Storage 파일과 등록 행은 보존한다.
begin;
alter table public.place_images add column if not exists is_public boolean not null default true;
alter policy "Place image paths readable" on public.place_images using (is_public);

do $$
declare
  cutoff constant timestamptz := '2026-12-24 00:00:00+09';
  hidden text;
begin
  update public.place_images p set is_public = false
  from storage.objects o
  where o.bucket_id = 'place-images' and o.name = p.object_path
    and p.sort_order = 0 and p.place_id not in ('gangnam-03', 'euljiro-30')
    and o.created_at < cutoff and o.updated_at < cutoff
    and exists (
      select 1 from public.place_images a
      join storage.objects b on b.bucket_id = 'place-images' and b.name = a.object_path
      where a.place_id = p.place_id and a.sort_order > 0 and a.is_public and b.created_at >= cutoff
    );
  select md5(string_agg(object_path, ',' order by object_path collate "C")) into hidden
    from public.place_images where not is_public;
  if hidden is distinct from '6a9941a7df2cec1561f9174d332ae156'
    or (select count(*) from public.place_images where is_public) <> 574
    or (select count(distinct place_id) from public.place_images where is_public) <> 147
    or (select count(*) from public.place_images where is_public and place_id in ('gangnam-03', 'euljiro-30')) <> 4
  then raise exception 'Photo selection changed';
  end if;
end $$;
set local role anon;
do $$ begin
  if (select count(place_id) from public.place_images) <> 574
    or (select count(*) from storage.objects where bucket_id = 'place-images') <> 574
  then raise exception 'Unexpected visible photo count';
  end if;
end $$;
set local role authenticated;
do $$ begin
  if (select count(place_id) from public.place_images) <> 574
    or (select count(*) from storage.objects where bucket_id = 'place-images') <> 574
  then raise exception 'Unexpected visible photo count';
  end if;
end $$;
select count(place_id) as visible_photos, (select count(*) from storage.objects where bucket_id = 'place-images') as visible_files from public.place_images;
commit;
