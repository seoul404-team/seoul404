// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const key = "seoul404:local-v9:1";
const hint = () => screen.queryByRole("button", { name: "위로 올라가 보세요" });

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
  HTMLElement.prototype.scrollTo = () => {};
});
afterEach(cleanup);

async function open(guided?: string[], talked = [1]) {
  localStorage.setItem(key, JSON.stringify({ onboarded: true, best: {}, plays: {}, talked, guided }));
  const { Explore } = await import("../src/features/explore/pages/Explore");
  const router = createMemoryRouter([{ path: "/explore", element: <Explore /> }], { initialEntries: ["/explore"] });
  render(<RouterProvider router={router} />);
  const view = document.querySelector<HTMLElement>(".ga-scroll")!;
  Object.defineProperty(view, "scrollHeight", { value: 3600 });
  return (top: number) => act(async () => {
    view.scrollTop = top;
    fireEvent.scroll(view);
  });
}

it("맵을 직접 위로 올리면 안내를 거두고, 다시 열어도 띄우지 않는다", async () => {
  const scroll = await open();
  await scroll(2700);
  await scroll(2650);
  expect(hint()).toBeTruthy();
  await scroll(2500);
  expect(hint()).toBeNull();
  cleanup();
  await open(["map"]);
  expect(hint()).toBeNull();
});

it("안내를 누르면 위로 올라가고 사라진다", async () => {
  await open();
  const scrollTo = vi.fn();
  document.querySelector<HTMLElement>(".ga-scroll")!.scrollTo = scrollTo;
  fireEvent.click(hint()!);
  expect(scrollTo).toHaveBeenCalledOnce();
  expect(hint()).toBeNull();
});

it("대사가 나오는 동안에는 안내를 띄우지 않는다", async () => {
  await open(undefined, []);
  expect(document.querySelector(".st-talk")).toBeTruthy();
  expect(hint()).toBeNull();
});
