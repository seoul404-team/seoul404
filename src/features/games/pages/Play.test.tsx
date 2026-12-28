// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href } from "../../../shared/navigation/paths";

vi.mock("../engine/GameEngine", () => ({
  GameEngine: ({ showTutorial }: { showTutorial: boolean }) => <output>{showTutorial ? "안내" : "바로 시작"}</output>,
}));

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(cleanup);

async function start(code: string, plays = {}) {
  localStorage.setItem("seoul404:local-v9:1", JSON.stringify({ onboarded: true, plays, best: { "5-4": 1 } }));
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
