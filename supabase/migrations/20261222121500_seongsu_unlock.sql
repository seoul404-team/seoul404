-- 지구 예절 시험의 추천 B 장소를 해당 게임을 깨는 시점에 열기.
update public.places set unlock_game_code = '4-2'
where id = 'seongsu-29' and area_id = 'seongsu' and name = '도토리오븐'
  and unlock_game_code = '4-3'
returning id, unlock_game_code;
