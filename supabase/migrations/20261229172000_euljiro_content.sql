-- 을지로 장소 콘텐츠 (Figma 3560:232). 공개 카탈로그와 v5.2의 한국어 문구를 함께 갱신한다.
-- 기존 값 또는 적용 후 값과 일치할 때만 진행한다. 한 곳이라도 다르면 전체를 취소한다.
do $euljiro$
declare
  item record;
begin
  for item in select * from (values
      ('euljiro-13', '산수갑산', '월–토 11:00–21:30 · 휴식 15:00–17:00', '월–토 11:30–21:30 · 휴식 15:00–17:00 / 일 휴무'),
      ('euljiro-14', '은주정', '월–토 10:30–22:00 · 주문 마감 21:30', '월–토 11:30–22:00 · 주문 마감 21:30'),
      ('euljiro-15', '을지다락', '11:00–21:00 · 주문 마감 20:00', '평일 11:00–21:00 · 주말 11:00–20:30 / 주문 마감 20:00'),
      ('euljiro-21', '호랑이', '화–토 11:00–18:00 · 주문 마감 17:30', '화–토 11:00–18:00 · 주문 마감 17:30 / 일·월 휴무'),
      ('euljiro-23', '커피한약방', '평일 10–22시 · 토 11–22시 · 일 11–20시 / 2층 30분 일찍 마감', '평일 10–22시 · 토 11–22시 · 일 11–20시'),
      ('euljiro-32', 'PS CENTER (구 을지예술센터)', '전시별 일정 확인 · 일·월 휴관 안내', '화–토 11:00–18:00 · 일·월·공휴일 휴관'),
      ('euljiro-09', 'N/A 갤러리', '목–토 12:00–19:00 · 일 14:00–19:00 / 월–수 휴무', '목–토 12:00–19:00 · 일 14:00–19:00 / 수 예약제 · 월·화 휴무')
  ) as changes(id, name, previous, revised)
  loop
    update public.places
       set opening_hours = item.revised
     where area_id = 'euljiro' and id = item.id and name = item.name
       and opening_hours in (item.previous, item.revised);
    if not found then raise exception '영업시간 확인 필요: %', item.id; end if;

    update seoul404_v52.places
       set hours = jsonb_set(hours, '{ko}', to_jsonb(item.revised))
     where content_id = md5('seoul404:v52:place:' || item.id)::uuid
       and hours->>'ko' in (item.previous, item.revised);
    if not found then raise exception 'v5.2 영업시간 확인 필요: %', item.id; end if;
  end loop;

  for item in select * from (values
      ('euljiro-28', '세운옥상', 'https://map.naver.com/p/search/세운상가 옥상', 'https://naver.me/GpCzev3b'),
      ('euljiro-02', '청계천', 'https://map.naver.com/p/search/청계천 수표교', 'https://naver.me/FK5viboB'),
      ('euljiro-04', '을지로 인쇄골목', 'https://map.naver.com/p/search/인현동 인쇄골목', 'https://naver.me/FbVDDrNC'),
      ('euljiro-06', '을지로 조명거리', 'https://map.naver.com/p/search/을지로 조명거리', 'https://map.naver.com/p/search/을지로 조명')
  ) as changes(id, name, previous, revised)
  loop
    update public.places
       set map_url = item.revised
     where area_id = 'euljiro' and id = item.id and name = item.name
       and map_url in (item.previous, item.revised);
    if not found then raise exception '지도 링크 확인 필요: %', item.id; end if;
  end loop;

  update public.places
     set representative_price = '무료'
   where area_id = 'euljiro' and id = 'euljiro-32' and name = 'PS CENTER (구 을지예술센터)'
     and representative_price in ('전시별 확인', '무료');
  if not found then raise exception 'PS CENTER 가격 확인 필요'; end if;

  update public.places
     set tip = '만남 장소는 ‘청계천 수표교’로 적으세요. 장충단공원에 있는 옛 수표교와 달라요.'
   where area_id = 'euljiro' and id = 'euljiro-02' and name = '청계천'
     and tip in ('수표교를 만남의 기준으로 정하세요. 다리 위에서 만나 함께 산책로로 내려가세요.', '만남 장소는 ‘청계천 수표교’로 적으세요. 장충단공원에 있는 옛 수표교와 달라요.');
  if not found then raise exception '청계천 팁 확인 필요'; end if;

  update seoul404_v52.contents
     set tip_i18n = jsonb_set(tip_i18n, '{ko}', to_jsonb('만남 장소는 ‘청계천 수표교’로 적으세요. 장충단공원에 있는 옛 수표교와 달라요.'::text))
   where kind = 'place' and id = md5('seoul404:v52:place:euljiro-02')::uuid
     and tip_i18n->>'ko' in ('수표교를 만남의 기준으로 정하세요. 다리 위에서 만나 함께 산책로로 내려가세요.', '만남 장소는 ‘청계천 수표교’로 적으세요. 장충단공원에 있는 옛 수표교와 달라요.');
  if not found then raise exception 'v5.2 청계천 팁 확인 필요'; end if;
end;
$euljiro$;
