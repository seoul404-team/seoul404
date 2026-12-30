import "./stampBoard.scss";
import { useEffect, useRef, useState } from "react";
import { popoColors, popoSheet } from "../../../shared/assets/popo";
import { chapters, games } from "../../games";
import { beats, boardSize, drawBoard, finale, frameTime, readPopo, type BoardArt } from "../model/stampBoard";

type Props = {
  time: number;
  moving: boolean;
  fresh?: number;
  // 지금 할 게임. 이 게임의 선만 흰색으로 보인다.
  next?: string;
  stamps: number[];
  cleared: (code: string) => boolean;
  color: number;
  // 없으면 그림으로만 두고, 기판을 쓰는 쪽에서 설명한다.
  label?: string;
  loading?: string;
};

export function StampBoard({ time, moving, fresh = 0, next, stamps, cleared, color, label, loading = "" }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [art, setArt] = useState<BoardArt>();
  const popo = popoColors[color] ?? popoColors[0];
  useEffect(() => {
    let alive = true;
    let body: HTMLCanvasElement | undefined;
    const show = () => { if (alive) setArt({ stamps: on, empties: off, popo: body }); };
    const load = (kind: string) => chapters.map((_, i) => {
      const image = new Image();
      image.onload = show;
      image.src = `/v8/confirmed/${kind}-${i + 1}.webp`;
      return image;
    });
    const on = load("stamp"), off = load("empty");
    const sheet = new Image();
    sheet.onload = () => { body = readPopo(sheet, popo.name === "검정" ? popo.glow : undefined); show(); };
    sheet.src = popoSheet(color);
    return () => { alive = false; };
  }, [color, popo]);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g) return;
    const codeAt = (chapter: number, index: number) => games.filter((item) => item.chapter === chapter)[index]?.code;
    const draw = (now: number) => drawBoard(g, art ?? { stamps: [], empties: [] }, {
      time: now, fresh, moving,
      full: stamps.length === chapters.length,
      glow: popo.glow,
      stamped: (chapter) => stamps.includes(chapter),
      cleared: (chapter, index) => cleared(codeAt(chapter, index) ?? ""),
      next: (chapter, index) => !!next && codeAt(chapter, index) === next,
    });
    draw(time);
    if (!moving || time < beats.end) return;
    const start = performance.now();
    const timer = window.setInterval(() => draw(time + (performance.now() - start) / 1000), frameTime);
    return () => clearInterval(timer);
  }, [art, time, moving, fresh, next, stamps, cleared, popo]);

  const full = stamps.length === chapters.length;
  const progress = time / beats.boot;
  return (
    <span className="ga-board" data-lit={stamps.join(" ")} data-next={next}>
      <canvas ref={canvas} {...boardSize} role={label && "img"} aria-label={label} aria-hidden={!label || undefined} />
      <span aria-hidden="true">
        <b lang="en" data-full={(full && (!fresh || time >= finale.open - 0.3)) || undefined}>SEOUL404</b>
        {progress < 1 && (
          <em>
            {[...loading].slice(0, Math.ceil(progress * 2 * loading.length)).join("")}
            <i style={{ "--done": Math.floor(progress * 11) / 10 } as React.CSSProperties} />
          </em>
        )}
      </span>
    </span>
  );
}
