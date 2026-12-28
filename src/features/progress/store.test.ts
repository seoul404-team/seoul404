// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { setOpenAll, useGameStore, useLanguage } from "./store";

it("같은 진행 상태를 공유하고 언어 변경과 임시 해금을 각각 반영한다", () => {
  const first = renderHook(useGameStore);
  const second = renderHook(useGameStore);
  let renders = 0;
  const language = renderHook(() => {
    renders++;
    return useLanguage();
  });
  const initial = first.result.current;
  const initialRenders = renders;
  expect(second.result.current).toBe(initial);
  act(() => setOpenAll(true));
  expect(first.result.current.stars).toBe(48);
  expect(second.result.current).toBe(first.result.current);
  expect(renders).toBe(initialRenders);
  act(() => setOpenAll(false));
  expect(first.result.current.stars).toBe(initial.stars);
  act(() => first.result.current.update({ language: "English" }));
  expect(language.result.current).toBe("English");
});
