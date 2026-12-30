// @vitest-environment node
import { expect, it } from "vitest";
import worker from "../cloudflare/worker";

it.each([
  ["text/html", "no-cache", "text/html", true],
  ["text/html", "max-age=0", "text/html", false],
  ["image/webp", "no-cache", "image/webp", false],
  ["text/html", "no-cache", "image/webp", false],
] as const)("Cloudflare 문서 요청 %s %s 응답 %s", async (accept, cache, type, hard) => {
  const request = new Request("https://example.org/places/tower/detail", {
    headers: { accept, "cache-control": cache },
  });
  const original = new Response("body", {
    headers: { "Content-Type": type, "Server-Timing": "app", "Cache-Control": "no-cache" },
  });
  const response = await worker.fetch(request, { ASSETS: { fetch: async () => original } });
  expect(response.headers.get("Server-Timing")).toBe(hard ? "app, seoul404-hard-reload" : "app");
  expect(response.headers.get("Cache-Control")).toBe(hard ? "no-store" : "no-cache");
  expect(await response.text()).toBe("body");
});

it("장소 직접 진입은 앱 문서를 요청하고 누락된 사진은 404를 유지한다", async () => {
  const ASSETS = {
    async fetch(request: Request) {
      return new URL(request.url).pathname === "/" ? new Response("app") : new Response(null, { status: 404 });
    },
  };
  const page = await worker.fetch(new Request("https://example.org/places/tower/detail"), { ASSETS });
  expect(await page.text()).toBe("app");
  const file = await worker.fetch(new Request("https://example.org/media/static/missing.webp"), { ASSETS });
  expect(file.status).toBe(404);
});
