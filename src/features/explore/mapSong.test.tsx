// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useGameStore } from "../progress";
import { mapSong } from "./data/mapSong";
import { Explore } from "./pages/Explore";

// 음악만 세고, 대사와 만화의 효과음은 세지 않는다.
const playing = vi.hoisted(() => ({ song: undefined as unknown }));
vi.mock("../../shared/audio/useMusic", async (load) => ({
  ...await load<typeof import("../../shared/audio/useMusic")>(),
  useMusic: (song: unknown) => { playing.song = song; },
}));

function update(change: { sound?: boolean; talked?: number[] }) {
  const { result, unmount } = renderHook(useGameStore);
  act(() => result.current.update(change));
  unmount();
}
beforeEach(() => update({ sound: true, talked: [1] }));
afterEach(() => {
  cleanup();
  update({ sound: true });
});
const open = () => render(<RouterProvider router={createMemoryRouter([{ path: "*", element: <Explore /> }])} />);

it("음악은 순서대로 이어지고 한 곡의 길이 안에서 시작한다", () => {
  const { sounds, length } = mapSong;
  expect(length).toBeCloseTo(64 * 60 / 126);
  expect(sounds.every(({ at, from }, i) => at >= (sounds[i - 1]?.at ?? 0) && at < length && from > 0)).toBe(true);
});

it("맵에서 음악이 나오고, 만화를 보는 동안에는 쉬었다가 돌아오면 다시 나온다", () => {
  const { container } = open();
  expect(playing.song).toBe(mapSong);
  fireEvent.click(container.querySelectorAll(".ga-bubble")[1]);
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(playing.song).toBeUndefined();
  fireEvent.click(screen.getByRole("button", { name: "SKIP" }));
  expect(playing.song).toBe(mapSong);
});

it("소리를 끄면 음악도 나오지 않는다", () => {
  update({ sound: false });
  open();
  expect(playing.song).toBeUndefined();
});
