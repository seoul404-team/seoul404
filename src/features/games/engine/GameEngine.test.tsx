// @vitest-environment jsdom
import { render, screen, cleanup } from "@testing-library/react";
import { expect, it, afterEach, vi } from "vitest";
import { games } from "../data/games";
import { GameEngine } from "./GameEngine";
import { stageDocument } from "./stageDocument";

afterEach(cleanup);

it("V8의 모든 게임은 해당 코드의 실행 파일과 내장 리소스만 연다", async () => {
  for (const { code, number, name } of games) {
    const html = await stageDocument({
      code,
      number,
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
    expect(html).toContain("data:font/woff2;base64,");
    expect(html).toContain('layout: "paused"');
    expect(html).toContain('id="pause-title" hidden src="data:image/webp;base64,');
    expect(html).toContain('id="pause-popo" hidden src="data:image/webp;base64,');
    expect(html).toContain('["처음부터", restart]');
    expect(html).toContain('["나가기", menu]');
    expect(html.match(/games\.push\(/g)).toHaveLength(1);
  }
});

it("목록에 있는 모든 게임에 화면을 밝히는 안내가 있다", async () => {
  const coached: string[] = [];
  for (const { code, number } of games) {
    const html = await stageDocument({
      code, number, parentOrigin: window.location.origin, sound: true, colorIndex: 0, showTutorial: true, bestScore: 0,
    });
    if (/^ {4}coach: \{$/m.test(html)) coached.push(code);
  }
  expect(coached).toEqual(games.map(({ code }) => code));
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
