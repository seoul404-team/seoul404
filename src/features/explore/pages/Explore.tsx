import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Stars } from "../../../shared/ui/Stars";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { chapters, games, gameTitle, maxStars, type Game } from "../../games";
import { useGameStore } from "../../progress";
import { chapterAt, fogHeight, mapPosition } from "../data/mapPoints";
import { LockNotice } from "./LockNotice";

const main = games.filter((g) => g.chapter);

function placeMarkers(view: HTMLDivElement) {
  view.style.setProperty("--scroll-offset", view.scrollTop + "px");
}

export function Explore() {
  const { state: request } = useLocation();
  const { state, stars, next, canPlay, cleared, pendingChapter } = useGameStore();
  const locked = main.find((g) => !canPlay(g.code));
  const frontier = main.filter((g) => canPlay(g.code)).at(-1)!;
  const requested = games.find((g) => g.code === (request?.code ?? request?.gameId ?? next));
  const [selected, select] = useState(() =>
    requested && canPlay(requested.code) ? requested : frontier,
  );
  const [panel, setPanel] = useState<"game" | { target: Game; fromPlace?: boolean } | null>(() =>
    requested && !canPlay(requested.code) ? { target: requested, fromPlace: !!request?.placeId } : "game",
  );
  const map = useRef<HTMLDivElement>(null);
  const positioned = useRef(false);
  const point = useRef<HTMLButtonElement>(null);
  const [zone, setZone] = useState(selected.chapter || 1);
  useLayoutEffect(() => {
    const focus = () => {
      const view = map.current;
      if (!view || !point.current) return;
      view.scrollTop = point.current.offsetTop - view.clientHeight * 0.45;
      placeMarkers(view);
    };
    if (panel !== "game" && positioned.current) return;
    positioned.current = true;
    focus();
    window.addEventListener("resize", focus);
    return () => window.removeEventListener("resize", focus);
  }, [selected, panel]);
  return (
    <section className="ga-explore">
      <div
        className="ga-scroll"
        ref={map}
        onClick={() => setPanel(null)}
        onScroll={(e) => {
          const el = e.currentTarget;
          placeMarkers(el);
          if (!el.scrollHeight) return;
          // 다른 구간까지 탐색한 뒤 화면 밖 게임의 시작 버튼이 남지 않도록 한다.
          if (panel === "game" && point.current) {
            const top = point.current.offsetTop - el.scrollTop;
            if (top + point.current.offsetHeight < 98 || top > el.clientHeight) setPanel(null);
          }
          const y = ((el.scrollTop + el.clientHeight * 0.45) / el.scrollHeight) * 3600;
          setZone(chapterAt(y));
        }}
      >
        <div className="ga-land">
          {locked && (
            <div
              aria-hidden="true"
              className="ga-fog"
              style={{ height: fogHeight(frontier.code, locked.code) }}
            />
          )}
          <div className="ga-markers">
            {games.map((g) => {
              const blocked = !canPlay(g.code);
              return (
                <button
                  type="button"
                  key={g.code}
                  aria-label={gameTitle(g)}
                  ref={selected === g ? point : undefined}
                  aria-pressed={panel === "game" && selected === g}
                  aria-disabled={blocked}
                  className={cleared(g.code) ? "done" : ""}
                  style={mapPosition(g.code)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (blocked) {
                      setPanel({ target: g });
                      return;
                    }
                    select(g);
                    setPanel("game");
                  }}
                >
                  {blocked && <LineIcon name="lock" size={15} />}
                  {g.chapter ? g.code : "+"}
                </button>
              );
            })}
          </div>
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
          <img src="/v8/confirmed/star-small.webp" width="16" alt="별" />
          {stars} / {maxStars}
        </span>
        <Link to={paths.gameList} state={{ chapter: selected.chapter }}>
          목록
        </Link>
      </header>
      {panel && panel !== "game" && (
        <article className="ga-popup">
          <LockNotice {...panel} next={next} pendingChapter={pendingChapter} />
          {pendingChapter ? (
            <Link className="v-btn" to={href.comic(String(pendingChapter))}>
              다음 이야기 보기
            </Link>
          ) : (
            <button
              className="v-btn"
              onClick={() => {
                select(frontier);
                setPanel("game");
              }}
            >
              현재 단계로 돌아가기
            </button>
          )}
        </article>
      )}
      {panel === "game" && canPlay(selected.code) && (
        <article className="ga-popup">
          <small>
            {state.plays[selected.code]
              ? "최고 기록 " + (state.highs[selected.code] ?? 0).toLocaleString("ko-KR")
              : "아직 안 해 봤어요"}
          </small>
          <h2>
            {gameTitle(selected)}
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
