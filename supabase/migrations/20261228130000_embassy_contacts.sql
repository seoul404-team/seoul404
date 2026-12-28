-- 국적별로 공개 가능한 연락처만 반환한다. 원본 테이블의 접근 권한은 유지한다.
begin;

create function public.seoul404_embassy_contacts(p_iso2 text)
returns table (purpose text, channel text, contact_type text, label_i18n jsonb, phone text, hours_i18n jsonb)
language sql stable security definer set search_path = ''
as $$
  select c.purpose, c.channel, c.contact_type, c.label_i18n, c.phone, c.hours_i18n
  from seoul404_v52.contacts c
  join seoul404_v52.countries n on n.iso2 = c.country_iso2
  where p_iso2 ~ '^[A-Z]{2}$'
    and c.country_iso2 = p_iso2
    and n.enabled and c.verified
    and c.purpose in ('main', 'emergency')
    and c.phone is not null and btrim(c.phone) <> ''
  order by c.sort_order, c.purpose, c.id;
$$;

revoke all on function public.seoul404_embassy_contacts(text) from public, anon, authenticated;
grant execute on function public.seoul404_embassy_contacts(text) to anon, authenticated;
commit;
