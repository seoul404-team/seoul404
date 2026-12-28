// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { byId, placeArtSrc } from "../../places";
import { href, paths } from "../../../shared/navigation/paths";
import { MapCard } from "./MapCard";

afterEach(cleanup);

function renderDetail(id: string, detail = true) {
  const close = vi.fn();
  const collapse = vi.fn();
  const mapKey = vi.fn();
  render(
    <MemoryRouter>
      <div onKeyDown={mapKey}>
        <MapCard place={byId(id)!} detail={detail} reveal={false} close={close} collapse={collapse} expand={vi.fn()} />
      </div>
    </MemoryRouter>,
  );
  return { close, collapse, mapKey };
}

it.each(["장소 정보 닫기", "닫기"])(
  "유명 장소 상세에서 %s를 누르면 같은 곳의 요약으로 돌아간다",
  name => {
    const { close, collapse } = renderDetail("tower");
    fireEvent.click(screen.getByRole("button", { name }));
    expect(collapse).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
  },
);

it("상세 배경을 누르면 요약을 다시 열지 않고 지도까지 닫는다", () => {
  const { close, collapse } = renderDetail("tower");
  fireEvent.click(screen.getByRole("button", { name: "지도로 돌아가기" }));
  expect(close).toHaveBeenCalledOnce();
  expect(collapse).not.toHaveBeenCalled();
});

it("잠금 시트에서 실제 해제 조건과 도전할 게임을 바로 확인한다", () => {
  const place = byId("cliff")!;
  const { close, collapse } = renderDetail(place.id, false);
  const sheet = screen.getByRole("dialog", { name: "잠긴 장소 요약" });
  const content = within(sheet);
  expect(content.getByRole("heading", { name: place.hint })).toBeTruthy();
  expect(content.getByText(/5-1 해방촌 108계단을 깨면 열려요/)).toBeTruthy();
  // 을지로는 아직 안개에 덮여 있어 맵에서 여는 방법을 알려 준다.
  expect(content.getByRole("link", { name: "잠금 해제 방법 보기" }).getAttribute("href")).toBe(paths.exploration);
  expect(sheet.querySelector("img.tv-thumb")?.getAttribute("src")).toBe(placeArtSrc("/v8/pixels/cliff-locked.webp"));
  expect(content.queryByText(place.name)).toBeNull();
  expect(sheet.querySelector("[data-image-kind='photo']")).toBeNull();
  fireEvent.click(content.getByRole("button", { name: "닫기" }));
  expect(close).toHaveBeenCalledOnce();
  expect(collapse).not.toHaveBeenCalled();
});

it("같은 게임이라도 장소별 필요 별 개수를 표시하고 바로 게임 안내로 연결한다", () => {
  renderDetail("ilmi", false);
  const sheet = within(screen.getByRole("dialog", { name: "잠긴 장소 요약" }));
  expect(sheet.getByText(/별 3개를 받으면 열려요/)).toBeTruthy();
  expect(sheet.getByRole("link", { name: "게임으로 열기" }).getAttribute("href")).toBe(href.tutorial("1-1"));
});

it("상세에서 저장과 새 그룹을 열고 닫아도 보던 상세를 유지한다", () => {
  const { close, collapse, mapKey } = renderDetail("tower");
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(collapse).not.toHaveBeenCalled();
  screen.getByRole("dialog").querySelector(".sm-group-list")!.scrollTop = 120;
  fireEvent.click(screen.getByRole("button", { name: "새 그룹 추가" }));
  fireEvent.keyDown(screen.getByLabelText("그룹 이름"), { key: "Escape" });
  expect(mapKey).not.toHaveBeenCalled();
  fireEvent(screen.getByRole("dialog", { name: "새 그룹" }), new Event("cancel"));
  const picker = screen.getByRole("dialog", { name: "어디에 저장할까냥?" });
  expect(picker.querySelector(".sm-group-list")?.scrollTop).toBe(120);
  fireEvent.click(within(picker).getByRole("button", { name: "닫기" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(close).not.toHaveBeenCalled();
  expect(collapse).not.toHaveBeenCalled();
  expect(screen.getByLabelText("장소 상세")).toBeTruthy();
});
