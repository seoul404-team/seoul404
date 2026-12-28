// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { countries } from "../data/countries";
import { countryCode } from "../data/countryNames";
import { embassyContacts } from "../api/embassyContacts";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/api/supabase", () => ({
  getSupabase: () => ({ client: { rpc } }),
}));

const contact = {
  purpose: "emergency",
  channel: "phone",
  contact_type: "공관 긴급 연락",
  label_i18n: { ko: "테스트 공관", ja: "テスト公館" },
  phone: "+00 000 000",
  hours_i18n: { ko: "테스트 시간" },
};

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
    if (code !== "KR") expect(embassyContacts(code!)).toBeDefined();
  }
  expect(embassyContacts("KE")).toEqual([]);
});

it("국적 선택 후 해당 국가의 여러 번호를 표시하고 언어별 이름과 시간 안내를 적용한다", async () => {
  const data = [contact, { ...contact, purpose: "main", phone: "000-000", hours_i18n: null }];
  rpc.mockReturnValue({ abortSignal: async () => ({ data, error: null }) });
  const { router, result } = await open("");
  expect(screen.getByText("국적을 선택해 주세요.")).toBeTruthy();
  expect(rpc).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("link", { name: /국적:/ }));
  fireEvent.click(await screen.findByText("일본"));
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(await screen.findByText("긴급 · +00 000 000")).toBeTruthy();
  expect(screen.getByText("대표 · 000-000")).toBeTruthy();
  expect(screen.getByText("테스트 시간")).toBeTruthy();
  expect(rpc).toHaveBeenCalledWith("seoul404_embassy_contacts", { p_iso2: "JP" });
  act(() => result.current.update({ language: "日本語" }));
  expect(screen.getAllByText("テスト公館")).toHaveLength(2);
  expect(rpc).toHaveBeenCalledTimes(1);
  router.dispose();
});

it.each([
  { data: null, error: new Error("offline") },
  { data: null, error: null },
  { data: [{ ...contact, phone: "" }], error: null },
])("실패나 잘못된 응답은 빈 목록과 구분하고 재시도한다", async response => {
  rpc.mockReturnValueOnce({ abortSignal: async () => response });
  rpc.mockReturnValue({ abortSignal: async () => ({ data: [], error: null }) });
  const { router } = await open("미국");
  expect(await screen.findByText("대사관 정보를 불러오지 못했어요.")).toBeTruthy();
  expect(screen.getByText(new RegExp(embassyContacts("US")![0].phone.slice(1)))).toBeTruthy();
  expect(screen.queryByText("아직 등록된 대사관 정보가 없어요.")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(await screen.findByText("아직 등록된 대사관 정보가 없어요.")).toBeTruthy();
  expect(rpc).toHaveBeenLastCalledWith("seoul404_embassy_contacts", { p_iso2: "US" });
  router.dispose();
});

it("국적 변경 전에 요청한 결과가 늦게 와도 새 국적의 안내를 덮어쓰지 않는다", async () => {
  let resolveOld!: (response: unknown) => void;
  const pending = new Promise(resolve => { resolveOld = resolve; });
  const abortSignal = vi.fn(() => pending);
  rpc.mockReturnValueOnce({ abortSignal });
  rpc.mockReturnValue({ abortSignal: async () => ({ data: [], error: null }) });
  const { router, result } = await open("일본");
  await vi.waitFor(() => expect(abortSignal).toHaveBeenCalled());
  act(() => result.current.update({ country: "대한민국" }));
  expect(await screen.findByText("대한민국은 국내 공통 연락처를 이용해 주세요.")).toBeTruthy();
  expect(rpc).toHaveBeenCalledTimes(1);
  await act(async () => resolveOld({ data: [contact], error: null }));
  expect(screen.queryByText("테스트 공관")).toBeNull();
  router.dispose();
});

it("대표 겸용 번호는 한 번만 표시하고 WhatsApp 전용 연락처를 구분한다", async () => {
  const data = [
    { ...contact, purpose: "main", contact_type: "대표" },
    { ...contact, contact_type: "대표번호 겸용" },
    { ...contact, channel: "WhatsApp", phone: "000-000" },
  ];
  rpc.mockReturnValue({ abortSignal: async () => ({ data, error: null }) });
  const { router } = await open("미국");
  expect(await screen.findByText("대표 · 긴급 · +00 000 000")).toBeTruthy();
  expect(screen.getAllByText(/\+00 000 000/)).toHaveLength(1);
  expect(screen.getByText("WhatsApp · 000-000")).toBeTruthy();
  router.dispose();
});

it("국적 저장 직후 서버 응답을 기다리지 않고 연락처를 표시하고 재방문 시 갱신된 번호를 쓴다", async () => {
  let complete!: (response: unknown) => void;
  rpc.mockReturnValue({ abortSignal: () => new Promise(resolve => { complete = resolve; }) });
  const { router } = await open("");
  const selectJapan = async () => {
    fireEvent.click(screen.getByRole("link", { name: /국적:/ }));
    fireEvent.click(await screen.findByText("일본"));
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
  };
  await selectJapan();
  expect(screen.getByText(new RegExp(embassyContacts("JP")![0].phone.slice(1)))).toBeTruthy();
  expect(screen.queryByText("대사관 정보를 불러오는 중이에요.")).toBeNull();
  await vi.waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
  await act(async () => complete({ data: [contact], error: null }));
  await selectJapan();
  expect(screen.getByText("긴급 · +00 000 000")).toBeTruthy();
  expect(rpc).toHaveBeenCalledTimes(1);
  router.dispose();
});
