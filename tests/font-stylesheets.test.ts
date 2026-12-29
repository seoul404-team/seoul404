// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { activateEntryFonts, createFontDelivery } from "../src/shared/i18n/fonts/stylesheets";

afterEach(() => {
  document.head.querySelectorAll("link").forEach(link => link.remove());
  delete window.seoulFontDelivery;
  vi.restoreAllMocks();
});

it("같은 파일의 동시 요청은 공유하고 다운로드 실패 뒤 다시 방문하면 재시도한다", async () => {
  const delivery = createFontDelivery();
  const first = delivery.prepare("/fonts/local.css");
  expect(delivery.prepare("/fonts/local.css")).toBe(first);
  expect(document.head.querySelectorAll("link")).toHaveLength(1);
  document.head.querySelector("link")!.dispatchEvent(new Event("error"));
  await first.pending;
  expect(first.ready).toBe(true);
  expect(document.head.querySelector("link")).toBeNull();
  delivery.forgetFailures();
  expect(delivery.prepare("/fonts/local.css")).not.toBe(first);
});

it("읽은 글꼴 파일은 다른 화면에 다녀온 뒤에도 즉시 재사용한다", async () => {
  const delivery = createFontDelivery();
  const first = delivery.prepare("/fonts/cached.css");
  const fonts = Object.getOwnPropertyDescriptor(document, "fonts");
  Object.defineProperty(document, "fonts", { configurable: true, value: new Set() });
  try {
    document.head.querySelector("link")!.dispatchEvent(new Event("load"));
    await first.pending;
    delivery.forgetFailures();
    expect(delivery.prepare("/fonts/cached.css").ready).toBe(true);
    expect(document.head.querySelectorAll("link")).toHaveLength(1);
  } finally {
    if (fonts) Object.defineProperty(document, "fonts", fonts);
    else Reflect.deleteProperty(document, "fonts");
  }
});

it("문서에서 미리 받은 글꼴은 전역 스타일 다음에 한 번만 적용한다", () => {
  const hint = document.createElement("link");
  hint.rel = "preload";
  hint.as = "style";
  hint.href = "/fonts/cached.css";
  hint.dataset.entryFont = "";
  const globalStyle = document.createElement("link");
  globalStyle.rel = "stylesheet";
  globalStyle.href = "/app.css";
  document.head.append(hint, globalStyle);

  activateEntryFonts(createFontDelivery);
  window.seoulFontDelivery!.prepare("/fonts/cached.css");
  const sheets = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'));
  expect(sheets.map(sheet => sheet.getAttribute("href"))).toEqual(["/app.css", "/fonts/cached.css"]);
});
