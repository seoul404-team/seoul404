import { expect, it } from "vitest";
import snapshot from "../../features/places/data/places.snapshot.json";
import { discoveryCopy } from "./discovery";

// #50에서 제거하는 두 곳은 번역하지 않는다.
const places = snapshot.filter(({ id }) => !["euljiro-31", "euljiro-35"].includes(id));

it.each(["English", "日本語", "中文"])("%s로 장소 이름, 분류, 소개, 힌트, 영업시간을 모두 표시한다", (language) => {
  const { tr, hoursText } = discoveryCopy(language);
  const untranslated = places.flatMap(({ name, kind, summary, lock_hint, opening_hours }) =>
    [tr(name), tr(kind), tr(summary), tr(lock_hint ?? ""), hoursText(opening_hours ?? "")].filter(text => /[가-힣]/.test(text)));
  expect(untranslated).toEqual([]);
});

it("영업시간의 월과 요일, 시각을 구분하고 한국어 원문은 그대로 둔다", () => {
  const hours = "화–일 09:00–21:00 · 11–3월 20시 종료 / 월 휴관";
  expect(discoveryCopy("English").hoursText(hours)).toBe("Tue–Sun 09:00–21:00 · Nov–Mar 20:00 close / Mon closed");
  expect(discoveryCopy("日本語").hoursText(hours)).toBe("火–日 09:00–21:00 · 11–3月 20:00 終了 / 月 休館");
  expect(discoveryCopy("한국어").hoursText(hours)).toBe(hours);
  expect(discoveryCopy("English").fill("{} 둘러보기", "Namsan")).toBe("Explore Namsan");
});

it("일본어와 중국어의 개수에는 얇은 공백을 넣고 소요 시간은 그대로 둔다", () => {
  const ja = discoveryCopy("日本語");
  const zh = discoveryCopy("中文");
  expect(ja.fill("{}곳", 12)).toBe("12\u2009か所");
  expect(zh.fill("{}곳", 12)).toBe("12\u2009处");
  expect(ja.tr("총 6시간 30분")).toBe("計6時間30分");
  expect(zh.tr("총 6시간 30분")).toBe("共6小时30分");
});
