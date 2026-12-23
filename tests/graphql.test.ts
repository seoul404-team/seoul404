import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { graphql } from "../src/shared/api/graphql";

const getSession = vi.hoisted(() => vi.fn());
vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({ auth: { getSession } })),
}));

const request = vi.fn<typeof fetch>();
const url = "https://example.supabase.co";
const key = "sb_publishable_test";
const query = "query Health { __typename }";

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", url + "/");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", key);
  vi.stubGlobal("fetch", request);
  request.mockReset().mockImplementation(async () =>
    Response.json({ data: { __typename: "Query" } }),
  );
  getSession.mockReset().mockResolvedValue({ data: { session: null }, error: null });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it.each([
  [undefined, key],
  [url, undefined],
  ["https://example.supabase.co.invalid", key],
  [url, "sb_secret_test"],
])("잘못된 환경변수는 통신 전에 거부한다 (%s)", async (project, token) => {
  vi.stubEnv("VITE_SUPABASE_URL", project);
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", token);
  vi.resetModules();
  const { getSupabase } = await import("../src/shared/api/supabase");
  expect(getSupabase).toThrow(expect.objectContaining({ code: "CONFIG" }));
  expect(request).not.toHaveBeenCalled();
});

it("클라이언트를 재사용하고 요청마다 현재 세션을 적용한다", async () => {
  const variables = { id: "서울 404" };
  const place = "query Place($id: ID!) { place(id: $id) { id } }";
  await graphql(place, { variables });
  const [endpoint, init] = request.mock.calls[0];
  expect(endpoint).toBe(url + "/graphql/v1");
  expect(init).toMatchObject({ method: "POST", redirect: "error" });
  expect(JSON.parse(String(init?.body))).toEqual({ query: place, variables });
  const headers = new Headers(init?.headers);
  expect(headers.get("apikey")).toBe(key);
  expect(headers.get("Content-Type")).toBe("application/json");
  expect(headers.has("Authorization")).toBe(false);

  getSession.mockResolvedValueOnce({
    data: { session: { access_token: "user-token" } },
    error: null,
  });
  await expect(graphql(query)).resolves.toEqual({ __typename: "Query" });
  const signedIn = new Headers(request.mock.calls[1][1]?.headers);
  expect(signedIn.get("Authorization")).toBe("Bearer user-token");
  expect(createClient).toHaveBeenCalledTimes(1);
});

it("인증 오류 시 익명 요청으로 재시도하지 않는다", async () => {
  getSession.mockResolvedValueOnce({ data: { session: null }, error: new Error() });
  await expect(graphql(query)).rejects.toMatchObject({ code: "AUTH" });
  getSession.mockRejectedValueOnce(new Error());
  await expect(graphql(query)).rejects.toMatchObject({ code: "AUTH" });
  expect(request).not.toHaveBeenCalled();
});

it.each([
  [403, { message: "internal" }, "HTTP"],
  [200, { errors: [{ message: "internal" }] }, "GRAPHQL"],
  [200, { data: { partial: true }, errors: [{ message: "internal" }] }, "GRAPHQL"],
  [200, { data: null }, "INVALID_RESPONSE"],
  [200, { data: [], errors: "internal" }, "INVALID_RESPONSE"],
] as const)("HTTP %i 응답을 %s 형태에 따라 처리한다", async (status, body, code) => {
  request.mockResolvedValueOnce(Response.json(body, { status }));
  const result = graphql(query);
  await expect(result).rejects.toMatchObject({ code, status });
  await expect(result).rejects.not.toThrow(/internal/);
});

it("네트워크 실패와 잘못된 JSON 응답을 구분한다", async () => {
  request.mockRejectedValueOnce(new TypeError("offline"));
  await expect(graphql(query)).rejects.toMatchObject({ code: "NETWORK" });
  request.mockResolvedValueOnce(new Response("<html>"));
  await expect(graphql(query)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
});

it("HTTP 헤더를 받은 뒤 연결이 끊긴 경우에도 네트워크 오류를 반환한다", async () => {
  const body = new ReadableStream({
    start(controller) {
      controller.error(new TypeError("connection closed"));
    },
  });
  request.mockResolvedValueOnce(new Response(body));
  await expect(graphql(query)).rejects.toMatchObject({ code: "NETWORK", status: 200 });
});

it("SDK를 불러오는 중 취소하면 세션 조회와 요청을 시작하지 않는다", async () => {
  const controller = new AbortController();
  const result = graphql(query, { signal: controller.signal });
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  await vi.dynamicImportSettled();
  expect(getSession).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();
});

it("세션 확인 중 페이지를 떠나면 나중에 세션이 도착해도 요청하지 않는다", async () => {
  vi.useFakeTimers();
  const controller = new AbortController();
  let finish!: () => void;
  getSession.mockReturnValueOnce(new Promise((resolve) => {
    finish = () => resolve({ data: { session: null }, error: null });
  }));
  const result = graphql(query, { signal: controller.signal });
  await vi.dynamicImportSettled();
  expect(getSession).toHaveBeenCalledTimes(1);
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  finish();
  await vi.advanceTimersByTimeAsync(0);
  expect(request).not.toHaveBeenCalled();
});

it("페이지 이동으로 이미 시작한 요청을 취소하면 네트워크 오류로 바꾸지 않는다", async () => {
  vi.useFakeTimers();
  const controller = new AbortController();
  request.mockImplementationOnce((_, init) => new Promise((_, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  }));
  const result = graphql(query, { signal: controller.signal });
  await vi.dynamicImportSettled();
  expect(request).toHaveBeenCalledTimes(1);
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

it("응답이 지연되면 실제 fetch 요청도 중단한다", async () => {
  vi.useFakeTimers();
  request.mockImplementationOnce(() => new Promise(() => {}));
  const result = expect(graphql(query)).rejects.toMatchObject({ code: "TIMEOUT" });
  await vi.dynamicImportSettled();
  await vi.advanceTimersByTimeAsync(15_000);
  await result;
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
});
