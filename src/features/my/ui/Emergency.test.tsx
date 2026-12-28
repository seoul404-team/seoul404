// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { countries } from "../data/countries";
import { countryCode } from "../data/countryNames";
import { embassyPhone } from "../api/embassyContacts";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/api/supabase", () => ({
  getSupabase: () => ({ client: { rpc } }),
}));

function response(data: unknown, error: Error | null = null) {
  return {
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    abortSignal: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(async () => ({ data, error })),
  };
}

async function open(country: string, language = "한국어") {
  // 각 방문은 새 문서에서 시작한다. 동일 문서 안의 재방문은 별도 테스트로 확인한다.
  vi.resetModules();
  const { useGameStore } = await import("../../progress");
  const { myRoutes } = await import("../routes");
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ country, language }));
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my/emergency"] });
  render(<RouterProvider router={router} />);
  return { router, result };
}

afterEach(() => {
  cleanup();
  rpc.mockReset();
});

it("선택 가능한 모든 국적은 고유한 국가 코드를 사용한다", () => {
  const codes = Object.values(countries).flat().map(countryCode);
  expect(new Set(codes).size).toBe(codes.length);
  for (const code of codes) {
    expect(code).toMatch(/^[A-Z]{2}$/);
    if (code !== "KR") expect(embassyPhone(code!)).toMatch(/^\+\d/);
  }
  expect(embassyPhone("KE")).toBe("+82237852903");
});

it("대만은 첫 화면부터 갱신 후까지 대표번호만 한 번 표시한다", async () => {
  const query = response({ purpose: "main", channel: "phone", phone: "+82263296000" });
  rpc.mockReturnValue(query);
  const { router, result } = await open("");
  expect(screen.getByText("국적을 선택해 주세요.")).toBeTruthy();
  expect(rpc).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("link", { name: /국적:/ }));
  fireEvent.click(await screen.findByText("대만"));
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("대만대표 · +82263296000");
  await vi.waitFor(() => expect(query.maybeSingle).toHaveBeenCalled());
  expect(rpc).toHaveBeenCalledWith("seoul404_embassy_contacts", { p_iso2: "TW" });
  expect(query.order.mock.calls).toEqual([
    ["purpose", { ascending: false }], ["channel", { ascending: false }],
  ]);
  expect(query.limit).toHaveBeenCalledWith(1);
  expect(status.querySelectorAll("p")).toHaveLength(1);
  expect(screen.queryByText(/1090802761/)).toBeNull();
  act(() => result.current.update({ language: "日本語" }));
  expect(status.textContent).toBe("台湾代表 · +82263296000");
  expect(rpc).toHaveBeenCalledTimes(1);
  router.dispose();
});

it.each([response(null, new Error("offline")), response({ phone: "" }), response([])])(
  "조회 실패 시 기존 번호를 유지하고 빈 응답으로도 지우지 않는다",
  async failed => {
    rpc.mockReturnValueOnce(failed).mockReturnValue(response(null));
    const { router } = await open("미국");
    expect(await screen.findByText("대사관 정보를 불러오지 못했어요.")).toBeTruthy();
    const number = "대표 · " + embassyPhone("US");
    expect(screen.getByText(number)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await vi.waitFor(() => expect(rpc).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("status").textContent).toBe("미국" + number);
    router.dispose();
  },
);

it("케냐 조회 결과가 비어도 확인한 기본 번호를 유지한다", async () => {
  const query = response(null);
  rpc.mockReturnValue(query);
  const { router } = await open("케냐");
  await vi.waitFor(() => expect(query.maybeSingle).toHaveBeenCalled());
  expect(screen.getByRole("status").textContent).toBe("케냐대표 · +82237852903");
  router.dispose();
});

it("국적 변경 전에 요청한 결과가 늦게 와도 새 국적의 안내를 덮어쓰지 않는다", async () => {
  let resolveOld!: (response: unknown) => void;
  const pending = new Promise(resolve => { resolveOld = resolve; });
  const maybeSingle = vi.fn(() => pending);
  rpc.mockReturnValueOnce({ ...response(null), maybeSingle });
  const { router, result } = await open("일본");
  await vi.waitFor(() => expect(maybeSingle).toHaveBeenCalled());
  act(() => result.current.update({ country: "대한민국" }));
  expect(screen.getByRole("status").textContent).toContain("1330");
  expect(rpc).toHaveBeenCalledTimes(1);
  await act(async () => resolveOld({ data: { phone: "+00 000 000" }, error: null }));
  expect(screen.getByRole("status").textContent).toBe("관광 안내 · 여행 통역1330");
  router.dispose();
});

it("대표번호가 없는 경우 서버의 다른 번호 하나만 쓴다", async () => {
  rpc.mockReturnValue(response({ purpose: "emergency", channel: "phone", phone: "000-000" }));
  const { router } = await open("미국");
  await screen.findByText("대표 · 000-000");
  expect(screen.getByRole("status").querySelectorAll("p")).toHaveLength(1);
  router.dispose();
});

it("국적 저장 직후 서버 응답을 기다리지 않고 연락처를 표시하고 재방문 시 갱신된 번호를 쓴다", async () => {
  let complete!: (response: unknown) => void;
  rpc.mockReturnValue({ ...response(null), maybeSingle: () => new Promise(resolve => { complete = resolve; }) });
  const { router } = await open("");
  const selectJapan = async () => {
    fireEvent.click(screen.getByRole("link", { name: /국적:/ }));
    fireEvent.click(await screen.findByText("일본"));
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
  };
  await selectJapan();
  expect(screen.getByText("대표 · " + embassyPhone("JP"))).toBeTruthy();
  await vi.waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
  await act(async () => complete({ data: { phone: "+00 000 000" }, error: null }));
  await selectJapan();
  expect(screen.getByText("대표 · +00 000 000")).toBeTruthy();
  expect(rpc).toHaveBeenCalledTimes(1);
  router.dispose();
});
