// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { byId } from "../../places";
import { MapCard } from "./MapCard";

afterEach(cleanup);

function renderDetail(id: string) {
  const close = vi.fn();
  const collapse = vi.fn();
  const mapKey = vi.fn();
  render(
    <MemoryRouter>
      <div onKeyDown={mapKey}>
        <MapCard place={byId(id)!} detail reveal={false} close={close} collapse={collapse} expand={vi.fn()} />
      </div>
    </MemoryRouter>,
  );
  return { close, collapse, mapKey };
}

it.each(["장소 정보 닫기", "닫기", "장소 요약으로 돌아가기"])(
  "유명 장소 상세에서 %s를 누르면 같은 곳의 요약으로 돌아간다",
  name => {
    const { close, collapse } = renderDetail("tower");
    fireEvent.click(screen.getByRole("button", { name }));
    expect(collapse).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
  },
);

it("열린 숨은 명소의 상세를 닫으면 지도로 돌아간다", () => {
  const { close, collapse } = renderDetail("jamdubong");
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
  expect(close).toHaveBeenCalledOnce();
  expect(collapse).not.toHaveBeenCalled();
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
