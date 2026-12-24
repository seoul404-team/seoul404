import "../explore.scss";
import { type AnimationEvent, type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Star } from "../../../shared/ui/Star";
import { Stars } from "../../../shared/ui/Stars";
import { chapters, games, gameTitle, maxStars, type Game } from "../../games";
import { setFog, useGameStore } from "../../progress";
import { chapterAt, fogHeight, mapPosition } from "../data/mapPoints";
import { stagePicture, steppingStones } from "../model/pixelArt";
import { MapScenery } from "../ui/MapScenery";
import { Walker } from "../ui/Walker";
import { LockNotice } from "./LockNotice";

// 자동은 기기 시간 6~18시를 낮으로 본다. 게임 원본처럼 새로 열면 자동으로 돌아온다.
const times = ["자동", "☀ 낮", "☾ 밤"];
let savedTime = 0;
const isNight = (time: number) => {
  if (time) return time === 2;
  const hour = new Date().getHours();
  return hour < 6 || hour >= 18;
};

// 안개 아래쪽 경계를 물결 모양으로 자른다.
const fogEdge = "polygon(0 0, 100% 0, " + Array.from({ length: 101 }, (_, i) => {
  const x = 201 - i * 2.01;
  const wave = 4 * Math.sin(x * 0.33) + 3 * Math.sin(x * 0.11 + 1);
  return `${((x / 201) * 100).toFixed(2)}% calc(100% - ${(16 - wave * 2).toFixed(1)}px)`;
}).join(", ") + ")";

// 한 번 반짝인 빛은 0.3~3.5초 쉬었다가 크기와 자리를 조금 바꿔 다시 반짝인다. 큰 빛은 드물게 나온다.
function twinkleLater({ target }: AnimationEvent) {
  const { style } = target as HTMLElement;
  style.animation = "none";
  void (target as HTMLElement).offsetWidth;
  style.animation = "";
  const size = Math.random();
  style.backgroundPositionY = (size < 0.45 ? 0 : size < 0.8 ? -34 : -68) + "px";
  const shift = () => Math.round(Math.random() * 6 - 3) * 2 + "px";
  style.translate = shift() + " " + shift();
  style.animationDelay = (0.3 + Math.random() ** 2 * 3.2).toFixed(2) + "s";
}

function placeMarkers(view: HTMLDivElement) {
  view.style.setProperty("--scroll-offset", view.scrollTop + "px");
}

export function Explore() {
  const { state: request } = useLocation();
  const { state, stars, next, fog, canPlay, cleared } = useGameStore();
  const current = games.find((g) => g.code === next)!;
  // 안개를 켠 채 첫 동네를 끝냈다면 그 동네의 마지막 게임에 머문다.
  const reachable = canPlay(next) ? current : games.filter((g) => canPlay(g.code)).at(-1)!;
  const requested = games.find((g) => g.code === (request?.code ?? request?.gameId ?? next));
  const [selected, select] = useState(() =>
    requested && canPlay(requested.code) ? requested : reachable,
  );
  const [panel, setPanel] = useState<"game" | { target: Game; fromPlace?: boolean } | null>(() => {
    if (requested && !canPlay(requested.code)) return { target: requested, fromPlace: !!request?.placeId };
    return request?.placeId || request?.gameId ? "game" : null;
  });
  const focused = panel && panel !== "game" ? panel.target : selected;
  const map = useRef<HTMLDivElement>(null);
  const positioned = useRef(false);
  const point = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLElement>(null);
  const [time, setTime] = useState(savedTime);
  const night = isNight(time);
  const [zone, setZone] = useState(selected.chapter);
  useLayoutEffect(() => {
    function center() {
      const view = map.current;
      if (!view || !point.current) return;
      const height = view.clientHeight;
      // 5-1 첫 구간은 원화의 하단 48px을 남기고, 다른 구간은 선택한 지점을 중심에 둔다.
      view.scrollTop = focused.code === "1-1" && !panel
        ? view.scrollHeight - height - 48
        : point.current.offsetTop - height * 0.45;
      placeMarkers(view);
    }
    // 고른 지점이 화면 안에 있으면 지도를 고정해 포포가 걷는 모습을 보여 주고, 가려질 때만 민다.
    function reveal() {
      const view = map.current;
      if (!view || !point.current) return;
      const y = point.current.offsetTop - view.scrollTop;
      if (y < 0 || y > view.clientHeight) return center();
      const top = 130, bottom = view.clientHeight - (popup.current?.offsetHeight ?? 0) - 90;
      if (y < top || y > bottom)
        view.scrollTo?.({ top: view.scrollTop + y - (y < top ? top + 30 : bottom - 30), behavior: "smooth" });
    }
    if (!positioned.current) center();
    else if (panel) reveal();
    positioned.current = true;
    window.addEventListener("resize", center);
    return () => window.removeEventListener("resize", center);
  }, [focused, panel]);
  function toggleFog() {
    const covering = !fog;
    setFog(covering);
    if (covering && focused.chapter > 1) {
      // 고른 게임이 안개에 덮이면 첫 동네로 돌아간다.
      const first = games.filter((g) => g.chapter === 1);
      positioned.current = false;
      select(first.find((g) => !cleared(g.code)) ?? first.at(-1)!);
      setPanel(null);
    } else if (!covering && panel && panel !== "game") {
      select(panel.target);
      setPanel("game");
    }
  }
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
          <MapScenery night={night} color={state.color} />
          {fog && (
            <div
              aria-hidden="true"
              className="ga-fog"
              data-night={night || undefined}
              style={{ height: fogHeight(1), "--fog-edge": fogEdge } as CSSProperties}
            />
          )}
          <img className="ga-scenery" src={steppingStones} alt="" />
          <div className="ga-markers">
            {games.map((g) => {
              const blocked = !canPlay(g.code);
              const kind = blocked ? "locked" : cleared(g.code) ? "done" : "open";
              const won = state.best[g.code] ?? 0;
              return (
                <button
                  type="button"
                  key={g.code}
                  aria-label={gameTitle(g)}
                  ref={focused === g ? point : undefined}
                  aria-pressed={selected === g}
                  aria-expanded={!!panel && focused === g}
                  aria-disabled={blocked}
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
                  <img src={stagePicture(g.number, kind)} alt="" />
                  {selected === g && (
                    <img className="ga-ring" src={stagePicture(g.number, kind, true)} alt="" />
                  )}
                  {!blocked && (
                    <span className="ga-stage-stars">
                      {[1, 2, 3].map((i) => <Star key={i} size={24} won={i <= won} />)}
                    </span>
                  )}
                </button>
              );
            })}
            <Walker target={focused.code} color={state.color} />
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
          <Star size={24} alt="별" />
          {stars} / {maxStars}
        </span>
        <Link to={paths.gameList} state={{ chapter: focused.chapter }} aria-label="목록">
          <LineIcon name="list" size={22} />
        </Link>
      </header>
      <div className="ga-map-tools">
        <button
          type="button"
          aria-label={"맵 시간: " + times[time]}
          onClick={() => {
            savedTime = (time + 1) % times.length;
            setTime(savedTime);
          }}
        >
          {times[time]}
        </button>
        <button type="button" aria-pressed={fog} aria-label="안개" onClick={toggleFog}>
          {fog ? "안개 켬" : "안개 끔"}
        </button>
      </div>
      {!panel && (
        <Link className="ga-book" to={paths.collection} aria-label="도감">
          <span>
            도감
            <Star size={38} />
          </span>
          <i aria-hidden="true" onAnimationEnd={twinkleLater}><b /><b /><b /></i>
        </Link>
      )}
      {panel && panel !== "game" && (
        <article className="ga-popup" ref={popup}>
          <LockNotice {...panel} />
          <button className="v-btn" onClick={toggleFog}>안개 끄기</button>
        </article>
      )}
      {panel === "game" && canPlay(selected.code) && (
        <article className="ga-popup" ref={popup}>
          <small>
            {state.plays[selected.code]
              ? "최고 기록 " + (state.highs[selected.code] ?? 0).toLocaleString("ko-KR")
              : "아직 안 해 봤어요"}
          </small>
          <h2>
            {gameTitle(selected)}
            <Stars count={state.best[selected.code] ?? 0} size={24} />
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
