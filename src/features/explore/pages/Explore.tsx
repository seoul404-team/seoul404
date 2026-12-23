import "../explore.scss";
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import gaze from "../../../../public/v8/gaze.svg?raw";
import { popoColors } from "../../../shared/assets/popo";
import { Link, useLocation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Stars } from "../../../shared/ui/Stars";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { chapters, games, gameTitle, maxStars, type Game } from "../../games";
import { useGameStore } from "../../progress";
import { chapterAt, fogHeight, mapPosition } from "../data/mapPoints";
import { LockNotice } from "./LockNotice";

const main = games.filter((g) => g.chapter);

// 원화의 검정 눈동자(#000)는 유지하고 몸통(black), 귀, 그림자만 바꾼다.
const markers = popoColors.map(({ body, ears, feet }) => {
  // 라임 몸통은 원본 귀와 같은 색이므로 각 원본 색을 한 번만 치환한다.
  const colors: Record<string, string> = { black: body, "#d4fc4f": ears, "#383737": feet };
  const svg = gaze.replace(/fill="(black|#d4fc4f|#383737)"/g, (_, key) => `fill="${colors[key]}"`);
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
});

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
  const [panel, setPanel] = useState<"game" | { target: Game; fromPlace?: boolean } | null>(() => {
    if (requested && !canPlay(requested.code)) return { target: requested, fromPlace: !!request?.placeId };
    return request?.placeId || request?.gameId ? "game" : null;
  });
  const [fog, setFog] = useState(!!panel && panel !== "game");
  const focused = panel && panel !== "game" ? panel.target : selected;
  const map = useRef<HTMLDivElement>(null);
  const positioned = useRef(false);
  const point = useRef<HTMLButtonElement>(null);
  const [zone, setZone] = useState(selected.chapter || 1);
  useLayoutEffect(() => {
    const focus = () => {
      const view = map.current;
      if (!view || !point.current) return;
      const height = view.clientHeight;
      // 5-1 첫 구간은 원화의 하단 48px을 남기고, 다른 구간은 선택한 지점을 중심에 둔다.
      view.scrollTop = focused.code === "1-1" && !panel
        ? view.scrollHeight - height - 48
        : point.current.offsetTop - height * 0.45;
      placeMarkers(view);
    };
    if (!panel && positioned.current) return;
    positioned.current = true;
    focus();
    window.addEventListener("resize", focus);
    return () => window.removeEventListener("resize", focus);
  }, [focused, panel]);
  return (
    <section className="ga-explore" data-node-id={panel && panel !== "game" ? "3188:12409" : "3188:12355"}>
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
            if (top + point.current.offsetHeight < 74 || top > el.clientHeight) setPanel(null);
          }
          const y = ((el.scrollTop + el.clientHeight * 0.45) / el.scrollHeight) * 3600;
          setZone(chapterAt(y));
        }}
      >
        <div className="ga-land">
          {locked && fog && (
            <div
              aria-hidden="true"
              className="ga-fog"
              style={{ height: fogHeight(frontier.code, locked.code) }}
            />
          )}
          <div className="ga-markers" style={{ "--popo-marker": markers[state.color] ?? markers[0] } as CSSProperties}>
            {games.map((g) => {
              const blocked = !canPlay(g.code);
              return (
                <button
                  type="button"
                  key={g.code}
                  aria-label={gameTitle(g)}
                  ref={focused === g ? point : undefined}
                  aria-pressed={selected === g}
                  aria-expanded={!!panel && focused === g}
                  aria-disabled={blocked}
                  className={cleared(g.code) ? "done" : ""}
                  style={mapPosition(g.code)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (blocked) {
                      if (g.chapter > frontier.chapter) setFog(true);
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
          <img src="/v8/confirmed/star-small.webp" width="24" alt="별" />
          {stars} / {maxStars}
        </span>
        <Link to={paths.gameList} state={{ chapter: focused.chapter }}>
          목록
        </Link>
      </header>
      {locked && (
        <button
          type="button"
          className="ga-fog-toggle"
          aria-pressed={fog}
          aria-label="안개"
          onClick={() => setFog(!fog)}
        >
          {fog ? "안개 켬" : "안개 끔"}
        </button>
      )}
      {!panel && (
        <Link className="ga-book" to={paths.collection} aria-label="도감">
          <span>
            도감
            <img src="/v8/confirmed/star-small.webp" width="38" alt="" />
          </span>
        </Link>
      )}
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
