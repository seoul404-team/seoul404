import { afterEach, expect, it, vi } from "vitest";
import { discoveryLayout } from "./discoveryLayout";

afterEach(() => vi.unstubAllGlobals());

it("실제 폰에서는 시안의 상태 표시줄 자리만큼 검색창을 올린다", () => {
  const size = { width: 402, height: 696 };
  expect(discoveryLayout(size).headerOffset).toBe(0);

  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(max-width: 32rem)" }));
  const phone = discoveryLayout(size);
  expect(phone.headerOffset).toBe(-40);
  // 아래쪽 시트 높이는 그대로 둔다.
  expect(phone.collapsed).toBe(614);

  // 홈 화면 앱에서는 검색창(58px + 보정값)이 상태 표시줄 바로 아래에 온다.
  vi.stubGlobal("document", { documentElement: {} });
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "62px" }));
  expect(58 + discoveryLayout(size).headerOffset).toBe(62);
});
