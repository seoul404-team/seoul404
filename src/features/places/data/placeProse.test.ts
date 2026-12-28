import { expect, it } from "vitest";
import { translateDirections, translatePrice } from "../../../shared/i18n/placeInfo";
import { loadProse, proseFor, translateProse } from "./placeProse";
import snapshot from "./places.snapshot.json";

it.each(["English", "日本語", "中文"])("%s로 모든 장소의 추천 이유, 팁, 가는 법, 가격을 표시한다", async (language) => {
  await loadProse(language);
  const prose = proseFor(language);
  if (!prose || prose === "failed") throw new Error("번역을 불러오지 못했다");
  const index = ["English", "日本語", "中文"].indexOf(language) as 0 | 1 | 2;
  const untranslated = snapshot.flatMap(({ id, reason, tip, directions, representative_price }) => [
    translateProse(prose, id, "reason", reason), translateProse(prose, id, "tip", tip),
    translateDirections(directions, index), translatePrice(representative_price, index),
  ].filter(text => !text || /[가-힣]/.test(text)));
  expect(untranslated).toEqual([]);
  expect(Object.keys(prose).sort()).toEqual(snapshot.map(({ id }) => id).sort());
});

it("원문이 바뀐 장소는 예전 번역 대신 새 원문을 보여 준다", async () => {
  await loadProse("English");
  const prose = proseFor("English");
  if (!prose || prose === "failed") throw new Error("번역을 불러오지 못했다");
  expect(translateProse(prose, "tower", "tip", "바뀐 안내")).toBe("바뀐 안내");
});

it("출구, 도보 시간, 버스, 금액의 숫자를 원문대로 옮긴다", () => {
  expect(translateDirections("녹사평역 2번출구 · 도보 23분 / 해방촌오거리 · 용산02", 0))
    .toBe("Noksapyeong Station Exit 2 · 23 min walk / Haebangchon Five-way Intersection stop · Bus Yongsan 02");
  expect(translateDirections("을지로입구역 1-1번출구 · 도보 약 1분", 1)).toBe("乙支路入口駅 1-1 番出口 · 徒歩約1分");
  expect(translateDirections("남산서울타워 정류장 · 01A·01B", 2)).toBe("南山首尔塔公交站 · 公交 01A, 01B");
  expect(translatePrice("매운 소곱창 쌀국수 18,900원부터", 0)).toBe("Spicy beef intestine rice noodles from ₩18,900");
});
