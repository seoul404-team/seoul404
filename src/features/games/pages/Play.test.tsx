// @vitest-environment jsdom
import "../../../../tests/explorationSession";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href } from "../../../shared/navigation/paths";

vi.mock("../engine/GameEngine", () => ({
  GameEngine: ({ showTutorial, onGuided }: { showTutorial: boolean; onGuided: () => void }) =>
    <output onClick={onGuided}>{showTutorial ? "안내" : "바로 시작"}</output>,
}));

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(cleanup);

async function start(code: string, plays = {}, guided?: string[]) {
  localStorage.setItem("seoul404:local-v9:1", JSON.stringify({ onboarded: true, plays, guided, best: { "5-4": 1 } }));
  const { Play } = await import("./Play");
  render(
    <MemoryRouter initialEntries={[href.tutorial(code)]}>
      <Routes><Route path="/games/:gameId/tutorial" element={<Play tutorial />} /></Routes>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("button", { name: "시작하기" }));
  return screen.getByRole("status").textContent;
}

it.each(["1-1", "2-2", "3-3"])("%s 안내는 한 판을 끝내기 전까지만 자동으로 나온다", async (code) => {
  expect(await start(code)).toBe("안내");
  cleanup();
  vi.resetModules();
  expect(await start(code, { [code]: 1 })).toBe("바로 시작");
});

it("게임을 시작하지 않고도 소개 화면에서 탐사 맵으로 나간다", async () => {
  localStorage.setItem("seoul404:local-v9:1", JSON.stringify({ onboarded: true, color: 4 }));
  const { Play } = await import("./Play");
  const { container } = render(
    <MemoryRouter initialEntries={[href.tutorial("1-1")]}>
      <Routes>
        <Route path="/games/:gameId/tutorial" element={<Play tutorial />} />
        <Route path="/explore" element={<p>탐사 맵</p>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByText("발판을 밟으며 남산 위로 올라가요")).toBeTruthy();
  // 소개 화면의 포포도 고른 색을 따라간다.
  expect(container.querySelector('[data-popo-mood="calm"] [fill="#893fff"]')).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  expect(screen.getByText("탐사 맵")).toBeTruthy();
});

it("안내를 한 번 보면 판을 끝내지 않고 나가도 그 게임에서는 다시 나오지 않는다", async () => {
  expect(await start("1-1")).toBe("안내");
  fireEvent.click(screen.getByRole("status"));
  const { guided, plays } = JSON.parse(localStorage.getItem("seoul404:local-v9:1")!);
  expect(guided).toEqual(["1-1"]);
  expect(plays).toEqual({});
  cleanup();
  vi.resetModules();
  expect(await start("1-1", {}, guided)).toBe("바로 시작");
  cleanup();
  vi.resetModules();
  expect(await start("1-2", {}, guided)).toBe("안내");
});
