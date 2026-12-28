-- 케냐 공관의 대표 전화는 공식 연락처에서 별도로 확인했다.
-- https://mfa.go.ke/missions/seoul
begin;
update seoul404_v52.contacts
set verified = true, checked_on = date '2026-12-28',
    source_url = 'https://mfa.go.ke/missions/seoul'
where country_iso2 = 'KE' and purpose = 'main' and channel = 'phone'
  and phone = '+82237852903' and verified = false
  and (select count(*) from seoul404_v52.contacts where country_iso2 = 'KE' and purpose = 'main') = 1;
commit;
