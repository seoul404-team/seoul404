import { expect, it } from "vitest";
import { landing } from "./landing";

it("착륙일 전후와 당일을 날짜로만 계산하고 잘못된 값은 미설정으로 본다", () => {
  const today = new Date(2026, 11, 28, 23, 59);
  expect(landing("2026-12-28", today)).toEqual({ date: "2026.12.28", dday: "D+0" });
  expect(landing("2027-01-05", today)?.dday).toBe("D-8");
  expect(landing("2026-12-25", today)?.dday).toBe("D+3");
  for (const value of [undefined, "", "내일", "12026-01-01"]) expect(landing(value, today)).toBeUndefined();
});
