import { expect, it } from "vitest";
import onboardingReload, { config } from "../netlify/edge-functions/onboarding-reload";

it("강력 새로고침 문서에만 캐시되지 않는 신호를 추가하고 다른 측정값은 유지한다", async () => {
  const match = (accept: string, cache: string) =>
    new RegExp(config.header.accept).test(accept) && new RegExp(config.header["cache-control"]).test(cache);
  expect(match("text/html,application/xhtml+xml", "no-cache")).toBe(true);
  expect(match("text/html", "max-age=0")).toBe(false);
  expect(match("image/webp", "no-cache")).toBe(false);

  const request = new Request("https://example.org/base");
  const next = async () => new Response("app", {
    headers: { "Content-Type": "text/html; charset=utf-8", "Server-Timing": "app;dur=3" },
  });
  const response = await onboardingReload(request, { next });
  expect(response.headers.get("Server-Timing")).toBe("app;dur=3, seoul404-hard-reload");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.text()).toBe("app");
});
