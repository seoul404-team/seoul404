import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, type RouteObject } from "react-router";
import { href, paths } from "../shared/navigation/paths";
import { games, chapters, finish, useGameStore, type Game } from "./store";
import { Missing } from "./ui";
import { Art, Unlock } from "./room/art";
import { Rewards, Comic, ChapterClear } from "./rewards";
import "./arcade.scss";

import { GameEngine } from "./engine/GameEngine";

// 3455:42604 · 402 × 3600 픽셀 원화에 대응하는 포인트
const points = [
  [126, 3338],
  [208, 3222],
  [234, 3108],
  [250, 3030],
  [264, 2962],
  [324, 2684],
  [324, 2552],
  [226, 2380],
  [130, 2276],
  [266, 1938],
  [302, 1790],
  [284, 1676],
  [140, 1124],
  [204, 990],
  [254, 880],
  [95, 2040],
  [105, 2800],
];
const title = (game: Game) => (game.chapter ? game.code + " " : "") + game.name;
const cap = games.length * 3;
const goals = [300, 3000, 350, 108, 2500, 2000, 180, 45, 15, 450, 800, 1500, 1200, 2400, 1200, 400, 600];

function Stars({ count, large = false }: { count: number; large?: boolean }) {
  return (
    <span className={"ga-stars" + (large ? " big" : "")} role="img" aria-label={"별 " + count + "개"}>
      {[1, 2, 3].map((i) => (
        <img
          key={i}
          alt=""
          src={
            "/v8/" +
            (large ? (i <= count ? "star-big" : "star-blank") : i <= count ? "star" : "star-edge") +
            ".svg"
          }
        />
      ))}
    </span>
  );
}

function Explore() {
  const loc = useLocation();
  const { state, stars, next } = useGameStore();
  const [selected, select] = useState(
    () => games.find((g) => g.code === (loc.state?.code ?? loc.state?.gameId ?? next)) ?? games[0],
  );
  const [open, setOpen] = useState(true);
  const map = useRef<HTMLDivElement>(null);
  const point = useRef<HTMLButtonElement>(null);
  const [zone, setZone] = useState(selected.chapter || 1);
  useLayoutEffect(() => {
    const focus = () => {
      const view = map.current;
      if (!view || !point.current) return;
      view.scrollTop = point.current.offsetTop - view.clientHeight * 0.45;
    };
    focus();
    window.addEventListener("resize", focus);
    return () => window.removeEventListener("resize", focus);
  }, [selected]);
  return (
    <section className="ga-explore">
      <div
        className="ga-scroll"
        ref={map}
        onClick={() => setOpen(false)}
        onScroll={(e) => {
          const el = e.currentTarget;
          const y = ((el.scrollTop + el.clientHeight * 0.45) / el.scrollHeight) * 3600;
          setZone(y > 2940 ? 1 : y > 2470 ? 2 : y > 2160 ? 3 : y > 1440 ? 4 : 5);
        }}
      >
        <div className="ga-land">
          {games.map((g, i) => (
            <button
              type="button"
              key={g.code}
              aria-label={title(g)}
              ref={selected === g ? point : undefined}
              aria-pressed={open && selected === g}
              className={state.best[g.code] ? "done" : ""}
              style={{ left: (points[i][0] / 402) * 100 + "%", top: (points[i][1] / 3600) * 100 + "%" }}
              onClick={(e) => {
                e.stopPropagation();
                select(g);
                setOpen(true);
              }}
            >
              {g.chapter ? g.code : "+"}
            </button>
          ))}
        </div>
      </div>
      <header>
        <Link to={paths.base} aria-label="기지로">
          <img src="/v8/map-back.svg" alt="" />
        </Link>
        <h1>
          {zone} {chapters[zone - 1]}
        </h1>
        <span>
          <img src="/v8/map-star.svg" width="16" alt="별" />
          {stars} / {cap}
        </span>
        <Link to={paths.gameList} state={{ chapter: selected.chapter }}>
          목록
        </Link>
      </header>
      {open && (
        <article className="ga-popup">
          <small>
            {state.plays[selected.code]
              ? "최고 기록 " + (state.highs[selected.code] ?? 0).toLocaleString("ko-KR")
              : "아직 안 해 봤어요"}
          </small>
          <h2>
            {title(selected)}
            <Stars count={state.best[selected.code] ?? 0} />
          </h2>
          <p>{selected.tip}</p>
          <Link to={href.tutorial(selected.code)} className="v-btn">
            게임하러 가기
          </Link>
        </article>
      )}
    </section>
  );
}

function GameList() {
  const loc = useLocation();
  const { state, next, stars, stamps } = useGameStore();
  const current = games.find((g) => g.code === next)!;
  const [expanded, setExpanded] = useState<number[]>(() => [
    0,
    ...stamps,
    loc.state?.chapter ?? current.chapter,
  ]);
  return (
    <div className="ga-list">
      <header>
        <Link to={paths.exploration}>
          <span>‹</span> 게임 목록
        </Link>
        <span>
          ★ {stars} / {cap}
        </span>
      </header>
      {[1, 2, 3, 4, 5, 0].map((c) => {
        const rows = games.filter((g) => g.chapter === c);
        const total = rows.reduce((n, g) => n + (state.best[g.code] ?? 0), 0);
        const shown = expanded.includes(c);
        return (
          <section key={c}>
            <button
              aria-expanded={shown}
              onClick={() => setExpanded(shown ? expanded.filter((n) => n !== c) : [...expanded, c])}
            >
              {c ? c + " " + chapters[c - 1] : "보너스 게임"}
              <span>{shown ? "★ " + total + " / " + rows.length * 3 : "펼치기 ＋"}</span>
            </button>
            {shown &&
              rows.map((g) => (
                <Link
                  key={g.code}
                  to={href.tutorial(g.code)}
                  className={g === current || (!c && !state.best[g.code]) ? "active" : ""}
                >
                  {title(g)}
                  <span>
                    {state.best[g.code]
                      ? "★ " + state.best[g.code]
                      : g === current
                        ? "지금 할 차례  ›"
                        : "해 보기  ›"}
                  </span>
                </Link>
              ))}
            {shown && stamps.includes(c) && (
              <Link to={href.chapterClear(String(c))}>
                스탬프 보기<span>이야기 ›</span>
              </Link>
            )}
          </section>
        );
      })}
      <footer>
        <Link className="v-btn" to={href.tutorial(next)}>
          이어서 하기 · {title(current)}
        </Link>
      </footer>
    </div>
  );
}

function Play({ tutorial = false }: { tutorial?: boolean }) {
  const { gameId } = useParams();
  const game = games.find((g) => g.code === gameId);
  const { state } = useGameStore();
  const navigate = useNavigate();
  if (!game) return <Missing />;
  const code = game.code;
  return (
    <GameEngine
      key={code + String(tutorial)}
      code={code}
      showTutorial={tutorial}
      colorIndex={state.color}
      sound={state.sound}
      bestScore={state.highs[code] ?? 0}
      onExit={() => navigate(paths.exploration, { state: { code }, replace: true })}
      onFinish={(score) => {
        const id = Date.now().toString(36);
        finish(game, id, score);
        navigate(href.result(id), { replace: true });
      }}
    />
  );
}

function Result() {
  const { runId } = useParams();
  const { state, next } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = games.find((g) => g.code === run?.code);
  if (!run || !game) return <Missing />;
  const { code } = game;
  const points = run.score.toLocaleString("ko-KR");
  const map = (
    <Link to={paths.exploration} state={{ code }} replace>
      탐사 맵으로
    </Link>
  );
  if (!run.stars)
    return (
      <section className="ga-fail">
        <h1>아깝다냥!</h1>
        <img src="/v8/cry.svg" width="95" alt="우는 포포" />
        <p>
          이번 기록 {points}
          {run.unit} · 별 0개
        </p>
        <footer>
          <Link to={href.play(code)} replace className="v-btn">
            다시 하기
          </Link>
          {map}
        </footer>
      </section>
    );
  const need =
    run.stars === 3
      ? 0
      : Math.ceil((goals[games.indexOf(game)] * [10, 14, 22][run.stars]) / 10) - run.score;
  return (
    <section className="ga-result">
      <Unlock total={run.total} delta={run.delta} />
      <h1>{title(game)} 클리어!</h1>
      <Stars count={run.stars} large />
      <div className="ga-score">
        <div>
          <small>{run.record && !run.first ? "최고 기록" : "점수"}</small>
          <strong>
            {points}
            {run.unit === "점" ? "" : run.unit}
          </strong>
        </div>
        <small>
          {run.stars < 3
            ? "별 " + (run.stars + 1) + "개까지 " + need + run.unit + " 더"
            : "별 3개를 모았어요!"}
        </small>
      </div>
      <div className="ga-meter">
        <p>
          획득한 별{" "}
          <b>
            +{run.delta}　전체 ★ {run.total} / {cap}
          </b>
        </p>
        <div>
          <span style={{ width: (run.total / cap) * 100 + "%" }} />
        </div>
        <small>
          {run.total < 15
            ? "별 " + (5 - (run.total % 5)) + "개 더 모으면 착용 아이템이 열려요"
            : "착용 아이템을 모두 모았어요"}
        </small>
      </div>
      {run.first && (
        <Link className="ga-gift" to={href.cards(run.id)}>
          <Art name={game.item} />
          <div>
            카드 {game.place ? 2 : 1}장을 받았어요
            <small>{game.place ? "장소 카드 1장 · " : ""}물건 카드 1장</small>
          </div>
        </Link>
      )}
      <footer>
        {run.first ? (
          <Link className="v-btn" to={href.cards(run.id)} replace>
            받은 카드 보기
          </Link>
        ) : (
          <Link className="v-btn" to={href.tutorial(next)} replace>
            다음 게임 하기
          </Link>
        )}
        <div>
          <Link to={href.play(code)} replace>
            다시 플레이
          </Link>
          {map}
        </div>
      </footer>
    </section>
  );
}

export const ArcadeRoutes: RouteObject[] = [
  { path: paths.exploration, Component: Explore },
  { path: paths.gameList, Component: GameList },
  { path: paths.tutorial, element: <Play tutorial /> },
  { path: paths.play, element: <Play /> },
  { path: paths.result, Component: Result },
  { path: paths.cards, Component: Rewards },
  { path: paths.chapterClear, Component: ChapterClear },
  { path: paths.comic, Component: Comic },
];
