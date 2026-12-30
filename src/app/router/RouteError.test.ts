import { recoveringScreen } from "../../shared/navigation/recovery";
// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { deferred, ScreenLoadError } from "../../shared/navigation/screen";
import { hasNewBuild } from "./RouteError";

afterEach(() => {
  document.head.replaceChildren();
  window.sessionStorage.clear();
  vi.unstubAllGlobals();
});

it("지연 로딩 실패를 잘못된 주소와 구분한다", async () => {
  const route = deferred("customize", async () => { throw new TypeError("Failed to load"); });
  expect(route.path).toBe("/base/customize");
  if (typeof route.lazy !== "function") throw new Error("Expected a lazy route");
  await expect(route.lazy()).rejects.toBeInstanceOf(ScreenLoadError);
});

it.each([
  ["/assets/index-old.js", false],
  ["/assets/index-new.js", true],
  ["", false],
] as const)("실행 중인 앱과 새 문서의 진입 파일을 비교한다", async (src, expected) => {
  document.head.innerHTML = '<script type="module" src="/assets/index-old.js"></script>';
  const html = src ? '<script type="module" src="' + src + '"></script>' : "";
  vi.stubGlobal("fetch", async () => new Response(html));
  expect(await hasNewBuild(new AbortController().signal)).toBe(expected);
});

it("실패한 주소에서 복구 표시를 한 번만 사용한다", () => {
  window.sessionStorage.setItem("seoul404:screen-recovery", window.location.href);
  expect(recoveringScreen()).toBe(true);
  expect(recoveringScreen()).toBe(false);
  window.sessionStorage.setItem("seoul404:screen-recovery", window.location.href + "other");
  expect(recoveringScreen()).toBe(false);
});
