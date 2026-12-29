// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { storageKey } from "./local";
import { initialState } from "../model/progress";
import { applySettings, clearPendingSettings, isPendingSetting, queueSettings, readPendingSettings } from "./preferences";

afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

it("같은 시각의 입력도 순서대로 재생하고 설정에 속하지 않는 값과 키는 건드리지 않는다", () => {
  vi.spyOn(Date, "now").mockReturnValue(1000);
  expect(queueSettings({ sound: false, best: {} }, false, [])).toBe(false);
  queueSettings({ country: "대만" }, false, []);
  queueSettings({ country: "일본", sound: false }, false, readPendingSettings());
  const fake = storageKey + ":pending-settings:1:000000000001002-1-1";
  localStorage.setItem(fake, JSON.stringify({ values: { onboarded: true, best: { "1-1": 3 }, color: "bad", location: true } }));
  const other = storageKey + ":pending-settings:2:000000000001003-1-1";
  localStorage.setItem(other, "다른 버전");
  const entries = readPendingSettings();
  expect(entries).toHaveLength(3);
  expect(applySettings(initialState(), entries)).toMatchObject({
    country: "일본", sound: false, color: 0, location: true, best: {}, onboarded: false,
  });
  clearPendingSettings(entries.slice(0, 1));
  expect(applySettings(initialState(), readPendingSettings()).country).toBe("일본");
  clearPendingSettings(readPendingSettings());
  expect(localStorage.getItem(other)).toBe("다른 버전");
});

it("기본 저장이 실패해도 설정을 보여 주고 다음 접속에서 마지막 변경까지 저장한 뒤 정리한다", async () => {
  const original = { ...initialState("포포"), onboarded: true, nicknameEdited: true };
  localStorage.setItem(storageKey, JSON.stringify(original));
  const set = Storage.prototype.setItem;
  const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
    if (key === storageKey) throw new DOMException("full", "QuotaExceededError");
    set.call(this, key, value);
  });
  vi.resetModules();
  const first = renderHook((await import("../store")).useGameStore);
  act(() => {
    first.result.current.update({ country: "대만" });
    first.result.current.update({ country: "일본" });
  });
  expect(first.result.current.state.country).toBe("일본");
  expect(Object.keys(localStorage).filter(isPendingSetting)).toHaveLength(2);
  expect(JSON.parse(localStorage.getItem(storageKey)!).country).toBe("");
  first.unmount();
  blocked.mockRestore();
  vi.resetModules();
  const reopened = renderHook((await import("../store")).useGameStore);
  expect(reopened.result.current.state.country).toBe("일본");
  expect(JSON.parse(localStorage.getItem(storageKey)!).country).toBe("일본");
  expect(Object.keys(localStorage)).toEqual([storageKey]);
  reopened.unmount();
});
