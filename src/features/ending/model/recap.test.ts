import { expect, it } from "vitest";
import { gameCodes } from "../../games";
import { initialState } from "../../progress/model/progress";
import { travelerTypes } from "../data/travelerTypes";
import { being, makeRecap, travelDates } from "./recap";

const now = new Date(2026, 11, 20, 9);
const state = { ...initialState("서연"), started: new Date(2026, 11, 18, 9).toISOString() };

it("게임 16개마다 여행자 유형이 하나씩 있고 짝이 서로 맞는다", () => {
  expect(travelerTypes.map(({ code }) => code).sort()).toEqual([...gameCodes].sort());
  for (const type of travelerTypes)
    expect(travelerTypes.find(({ name }) => name[0] === type.friend[0])?.friend).toBe(type.name);
});

it("입국일부터 세고, 없거나 아직 안 왔으면 처음 연 날부터 센다", () => {
  expect(travelDates({ ...state, trip: { start: "2026-12-14", end: "2026-12-20" } }, now).days).toBe(7);
  expect(travelDates({ ...state, trip: { start: "2026-12-14", end: "2026-12-16" } }, now).days).toBe(3);
  expect(travelDates(state, now)).toMatchObject({ start: "2026-12-18", end: "", days: 3 });
  expect(travelDates({ ...state, trip: { start: "2027-01-05", end: "" } }, now).start).toBe("2026-12-18");
  expect(travelDates({ started: "이상한 값" }, now).days).toBe(1);
});

it("영수증과 유형 카드는 가장 많이 한 같은 게임을 쓰고, 같으면 별이 많은 쪽이다", () => {
  const data = makeRecap({ ...state, plays: { "1-1": 3, "1-2": 3, "2-1": 1 }, best: { "1-1": 1, "1-2": 3 }, feats: { "1-2": 17 } }, [1, 2], now);
  expect(data.total).toBe(7);
  expect(data.words.receipt.title).toBe("제일 많이 한 건\n남산 돈까스였어요");
  expect(data.words.type).toEqual({ title: "당신은\n돈까스 암흑요리사예요", text: "남산 돈까스에서 태운 돈까스 17장" });
  expect(data.words.passport.title).toBe("동네 두 곳을\n다녀왔어요");
});

it("센 횟수가 없으면 판수를, 먼 거리는 km로 보여 준다", () => {
  expect(makeRecap({ ...state, plays: { "1-1": 2 } }, [], now).traveler).toMatchObject({ count: "2", unit: "판" });
  expect(makeRecap({ ...state, plays: { "4-1": 2 }, feats: { "4-1": 1540 } }, [], now).traveler).toMatchObject({ count: "1.5", unit: "km" });
});

it("한 게임이 없으면 영수증과 유형 카드를 건너뛴다", () => {
  expect(makeRecap(state, [], now).cards).toEqual(["box", "tickets", "passport", "photos"]);
});

it("자유 모드는 첫 플레이 전에도 리캡 6장을 보여 주고, 플레이 후에는 실제 유형을 쓴다", () => {
  const data = makeRecap(state, [1, 2, 3, 4, 5], now, true);
  expect(data.cards).toEqual(["box", "tickets", "passport", "receipt", "type", "photos"]);
  expect(data).toMatchObject({ rows: [], total: 0, words: { type: { title: "여행자 유형 예시" } } });
  const played = makeRecap({ ...state, plays: { "1-2": 2 } }, [], now, true);
  expect(played.words.type.title).toContain("돈까스 암흑요리사");
  expect(played.total).toBe(2);
});

it("받침에 맞춰 말끝을 붙인다", () => {
  expect([being("마스터"), being("조각가"), being("호떡 도둑"), being("끝없는 남산", true)])
    .toEqual(["마스터예요", "조각가예요", "호떡 도둑이에요", "끝없는 남산이었어요"]);
});

it("여행자 유형과 리캡 문구는 다른 언어에서 한국어를 쓰지 않고, 그림에도 같은 언어를 쓴다", () => {
  for (const language of ["English", "日本語", "中文"]) for (const { code } of travelerTypes) for (const stamps of [[], [1, 2], [1, 2, 3, 4, 5]]) for (const feats of [{}, { [code]: 1540 }]) {
    const { copy, ...data } = makeRecap({ ...state, language, plays: { [code]: 2 }, feats }, stamps, now);
    expect(JSON.stringify(data)).not.toMatch(/[가-힣]/);
    expect(copy.t("refund")).not.toMatch(/[가-힣]/);
  }
  const english = makeRecap({ ...state, language: "English", plays: { "1-2": 3 }, feats: { "1-2": 17 } }, [1, 2], now);
  expect(english.words.type).toEqual({ title: "You’re the\nCutlet Chef of Darkness", text: "Namsan Cutlet · Cutlets burned: 17" });
  expect(english.words.passport.title).toBe("Neighborhoods\nvisited: 2");
});
