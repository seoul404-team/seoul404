// @vitest-environment jsdom
import { act, render, screen, cleanup, fireEvent } from "@testing-library/react";
import { expect, it, afterEach, vi } from "vitest";
import { games } from "../data/games";
import * as documentLoader from "./stageDocument";
import * as recovery from "../../../shared/navigation/recovery";
import { GameEngine } from "./GameEngine";
import { stageDocument } from "./stageDocument";

afterEach(cleanup);

it("V8의 모든 게임은 해당 코드의 실행 파일과 내장 리소스만 연다", async () => {
  for (const { code, name } of games) {
    const html = await stageDocument({
      code,
      parentOrigin: window.location.origin,
      sound: true,
      colorIndex: 0,
      showTutorial: true,
      bestScore: 0,
    });
    expect(html).toContain(name);
    expect(html).not.toContain("@media/");
    expect(html).toContain("data:image/webp;base64,");
    expect(html).toContain("data:font/woff;base64,");
    const bodyFont = html.match(/font-family: Pretendard;[^}]*?base64,([^)]*)/);
    expect(bodyFont).not.toBeNull();
    expect(bodyFont![1].length).toBeLessThan(300_000);
    const decodeImages = html.indexOf("await Promise.all(assets)");
    const paintPopo = html.indexOf("popoPaint();");
    expect(decodeImages).toBeGreaterThan(-1);
    expect(paintPopo).toBeGreaterThan(decodeImages);
    expect(paintPopo).toBeLessThan(html.indexOf("enterStage(games[0])"));
    const decodeFaces = html.indexOf("Array.from(document.fonts, face => face.load())");
    expect(decodeFaces).toBeGreaterThan(-1);
    expect(html.indexOf("enterStage(games[0])")).toBeGreaterThan(decodeFaces);
    expect(html).not.toContain("gback");
    expect(html).toContain('<canvas id="c" tabindex="0"');
    expect(html).toContain('<div id="coach" tabindex="-1"');
    expect(html).toContain('<button id="pz" aria-label="일시정지">');
    expect(html).toContain('layout: "paused"');
    expect(html).toContain('id="pause-title" hidden src="data:image/webp;base64,');
    expect(html).toContain('<div id="pause-popo" class="ppic" hidden></div>');
    expect(html).toContain('["처음부터", restart]');
    expect(html).toContain('["나가기", menu]');
    expect(html.match(/games\.push\(/g)).toHaveLength(1);
  }
});

it("화면을 직접 누르는 게임도 키보드 조작과 안내를 함께 제공한다", async () => {
  for (const { code } of games) {
    const html = await stageDocument({
      code, parentOrigin: window.location.origin, sound: false, colorIndex: 0, showTutorial: true, bestScore: 0,
    });
    if (!html.includes("pad: [],")) continue;
    expect(html, code).toContain("keyInput(direction");
    expect(html, code).toContain("keyboard: [[");
  }
});

it("목록에 있는 모든 게임에 화면을 밝히는 안내가 있다", async () => {
  const coached: string[] = [];
  for (const { code } of games) {
    const html = await stageDocument({
      code, parentOrigin: window.location.origin, sound: true, colorIndex: 0, showTutorial: true, bestScore: 0,
    });
    if (/^ {4}coach: \{$/m.test(html)) coached.push(code);
  }
  expect(coached).toEqual(games.map(({ code }) => code));
});

it("고른 언어의 번역을 게임에 넣고 한국어에는 넣지 않는다", async () => {
  const open = (language?: string) => stageDocument({
    code: "3-1", language, parentOrigin: window.location.origin, sound: true, colorIndex: 0, showTutorial: true, bestScore: 0,
  });
  const english = await open("English");
  expect(english).toContain('"lang":"en"');
  expect(english).toContain('"코엑스 길 건너기":"COEX Crossing"');
  expect(english).toContain('"{}칸":"{0} steps"');
  expect(english).toContain('"풍덩!":"Splash!"');
  expect(await open("한국어")).toBe(await open());
  expect(await open()).not.toContain('"words":');
});

it("일본어와 중국어는 앱이 가진 글꼴 묶음 중 게임이 쓰는 것만 게임에 넣는다", async () => {
  const style = document.createElement("style");
  const face = (family: string, weight: string, file: string, range: string) =>
    `@font-face { font-family: "${family}"; font-weight: ${weight}; src: url("/${file}.woff2") format("woff2"); unicode-range: ${range}; }`;
  style.textContent = [
    face("Paperlogy", "600", "ja", "U+3040-30FF"), face("Paperlogy", "500", "medium", "U+3040-30FF"),
    face("Paperlogy", "600", "unused", "U+0370-03FF"), face("Noto Sans SC", "100 900", "zh", "U+3001-9FFF"),
  ].join("\n");
  document.head.append(style);
  const asked: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: URL) => {
    asked.push(url.pathname);
    return new Response(new Blob(["font"]));
  }));
  const open = (language: string) => stageDocument({
    code: "3-1", language, parentOrigin: window.location.origin, sound: true, colorIndex: 0, showTutorial: true, bestScore: 0,
  });
  try {
    await open("English");
    expect(asked).toEqual([]);
    await open("日本語");
    expect(asked.splice(0).sort()).toEqual(["/ja.woff2", "/zh.woff2"]);
    await open("中文");
    expect(asked).toEqual(["/zh.woff2"]);
  } finally {
    vi.unstubAllGlobals();
    style.remove();
  }
});

it("현재 게임 프레임이 보낸 종료 결과만 한 번 전달한다", async () => {
  const finish = vi.fn();
  const exit = vi.fn();
  render(<GameEngine code="1-1" onFinish={finish} onExit={exit} />);
  const frame = await screen.findByTitle<HTMLIFrameElement>("1-1 미니게임");
  expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
  const result = { stars: 2, score: 430, unit: "m" };
  function send(code: string, source: Window | null) {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { code, type: "arcade:finish", ...result },
        origin: "null",
        source,
      }),
    );
  }
  send("1-1", null);
  send("1-2", frame.contentWindow);
  expect(finish).not.toHaveBeenCalled();
  send("1-1", frame.contentWindow);
  send("1-1", frame.contentWindow);
  expect(finish).toHaveBeenCalledExactlyOnceWith(result);
  expect(exit).not.toHaveBeenCalled();
});

function ready(frame: HTMLIFrameElement) {
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      data: { code: "2-2", type: "arcade:controls" }, origin: "null", source: frame.contentWindow,
    }));
  });
}

it("준비 전후 소리가 변경돼도 같은 게임에 최신 설정만 전달한다", async () => {
  const props = { code: "2-2", onFinish: vi.fn(), onExit: vi.fn() };
  const { rerender } = render(<GameEngine {...props} hold />);
  const frame = await screen.findByTitle<HTMLIFrameElement>("2-2 미니게임");
  const doc = frame.srcdoc;
  const post = vi.spyOn(frame.contentWindow!, "postMessage");
  rerender(<GameEngine {...props} hold sound={false} />);
  ready(frame);
  expect(document.activeElement === frame).toBe(false);
  expect(post).toHaveBeenCalledWith({ type: "arcade:sound", code: "2-2", sound: false }, "*");
  rerender(<GameEngine {...props} sound={false} />);
  post.mockClear();
  rerender(<GameEngine {...props} sound colorIndex={2} bestScore={500} />);
  await vi.dynamicImportSettled();
  expect(post).toHaveBeenCalledExactlyOnceWith({ type: "arcade:sound", code: "2-2", sound: true }, "*");
  expect(screen.getByTitle("2-2 미니게임")).toBe(frame);
  expect(frame.srcdoc === doc).toBe(true);
});

it("재도전은 시작 신호 없이 준비 직후 한 번만 키보드 포커스를 받는다", async () => {
  const props = { code: "2-2", onFinish: vi.fn(), onExit: vi.fn() };
  const { rerender } = render(<GameEngine {...props} />);
  const frame = await screen.findByTitle<HTMLIFrameElement>("2-2 미니게임");
  const post = vi.spyOn(frame.contentWindow!, "postMessage");
  const focus = vi.spyOn(frame, "focus");
  ready(frame);
  expect(document.activeElement === frame).toBe(true);
  rerender(<GameEngine {...props} sound={false} />);
  ready(frame);
  expect(focus).toHaveBeenCalledOnce();
  expect(post).not.toHaveBeenCalledWith({ type: "arcade:begin" }, "*");
});

it("소개가 떠 있는 동안 게임은 배경만 그리며 기다리다가 시작 신호를 한 번 받는다", async () => {
  const props = { code: "2-2", onFinish: vi.fn(), onExit: vi.fn() };
  const { rerender } = render(<GameEngine {...props} hold />);
  const frame = await screen.findByTitle<HTMLIFrameElement>("2-2 미니게임");
  const post = vi.spyOn(frame.contentWindow!, "postMessage");
  const begins = () => post.mock.calls.filter(([data]) => data.type === "arcade:begin").length;
  expect(screen.queryByRole("status")).toBeNull();
  rerender(<GameEngine {...props} />);
  // 아직 준비 전이면 로딩을 보여주고, 준비된 뒤에 신호를 보낸다.
  expect(screen.getByRole("status")).toBeTruthy();
  expect(begins()).toBe(0);
  ready(frame);
  expect(screen.queryByRole("status")).toBeNull();
  expect(begins()).toBe(1);
  expect(document.activeElement === frame).toBe(true);
  expect(screen.getByTitle("2-2 미니게임")).toBe(frame);
});

it("게임이 보낸 조작 안내를 화면 틀 바깥에 보여주고 게임을 나가면 지운다", async () => {
  const { unmount, container } = render(<GameEngine code="3-1" onFinish={vi.fn()} onExit={vi.fn()} />);
  const frame = await screen.findByTitle<HTMLIFrameElement>("3-1 미니게임");
  const send = (keys: unknown) => act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      data: { code: "3-1", type: "arcade:controls", title: "3-1 코엑스 길 건너기", text: "방향키로 건너요", keys },
      origin: "null",
      source: frame.contentWindow,
    }));
  });
  send([["Esc"]]);
  expect(screen.queryByLabelText("키보드 안내")).toBeNull();
  send([["↑ ← →", "움직이기"], ["Esc", "일시정지"]]);
  const guide = screen.getByLabelText("키보드 안내");
  expect(container.contains(guide)).toBe(false);
  expect([...guide.querySelectorAll("kbd")].map((key) => key.textContent)).toEqual(["↑ ← →", "Esc"]);
  expect(screen.getByTitle("3-1 미니게임")).toBe(frame);
  unmount();
  expect(screen.queryByLabelText("키보드 안내")).toBeNull();
});

it("안내를 다 보면 바깥에 알리고, 본 기록이 바뀌어도 하던 판을 다시 불러오지 않는다", async () => {
  const guided = vi.fn();
  const props = { code: "1-1", onFinish: vi.fn(), onExit: vi.fn(), onGuided: guided };
  const { rerender } = render(<GameEngine {...props} showTutorial />);
  const frame = await screen.findByTitle<HTMLIFrameElement>("1-1 미니게임");
  const doc = frame.srcdoc;
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      data: { code: "1-1", type: "arcade:guided" }, origin: "null", source: frame.contentWindow,
    }));
  });
  expect(guided).toHaveBeenCalledOnce();
  rerender(<GameEngine {...props} showTutorial={false} />);
  await act(() => new Promise((done) => setTimeout(done, 50)));
  expect(screen.getByTitle<HTMLIFrameElement>("1-1 미니게임")).toBe(frame);
  expect(frame.srcdoc).toBe(doc);
});

it("오프라인에서 스테이지 로딩이 실패하면 연결 복구 후 첫 재시도로 문서를 다시 연다", async () => {
  const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  const load = vi.spyOn(documentLoader, "stageDocument").mockRejectedValueOnce(new Error("offline"));
  const reload = vi.spyOn(recovery, "reloadScreen").mockReturnValue(true);
  const finish = vi.fn();
  try {
    render(<GameEngine code="1-1" onExit={vi.fn()} onFinish={finish} />);
    const retry = await screen.findByRole("button", { name: "다시 시도" });
    fireEvent.click(retry);
    expect(reload).not.toHaveBeenCalled();
    online.mockReturnValue(true);
    fireEvent.click(retry);
    expect(reload).toHaveBeenCalledExactlyOnceWith(false);
    expect(load).toHaveBeenCalledTimes(1);
    expect(finish).not.toHaveBeenCalled();
  } finally {
    vi.restoreAllMocks();
  }
});
