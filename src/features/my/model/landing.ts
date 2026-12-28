// 서울 착륙일은 여행 시작일(YYYY-MM-DD)이다. 시간대에 따라 하루가 밀리지 않도록 날짜만 비교한다.
export function landing(start: string | undefined, today = new Date()) {
  const [, year, month, day] = start?.match(/^(\d{4})-(\d{2})-(\d{2})$/) ?? [];
  if (!year) return;
  const days = (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(+year, +month - 1, +day)) / 86400000;
  if (Number.isNaN(days)) return;
  return { date: `${year}.${month}.${day}`, dday: days < 0 ? `D${days}` : `D+${days}` };
}
