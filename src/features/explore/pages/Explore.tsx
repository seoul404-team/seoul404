import "../explore.scss";
import { type AnimationEvent, type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { wakeSound } from "../../../shared/audio/sound";
import { useMusic } from "../../../shared/audio/useMusic";
import { href, paths } from "../../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Star } from "../../../shared/ui/Star";
import { Stars } from "../../../shared/ui/Stars";
import { chapters, gameByCode, gameCopy, games, maxStars, type Game } from "../../games";
import { useUnreadAwards } from "../../collection";
import { seeGuide, seeStory, useGameStore } from "../../progress";
import { ComicStrip, Talk } from "../../story";
import { mapSong } from "../data/mapSong";
import { bubbleSpot, chapterAt, filmSpots, fogHeight, mapPosition } from "../data/mapPoints";
import { bubblePicture, filmFrames, newDot, playMark, stagePicture, steppingStones } from "../model/pixelArt";
import { MapScenery } from "../ui/MapScenery";
import { Walker } from "../ui/Walker";
import { LockNotice } from "./LockNotice";

// 자동은 기기 시간 6~18시를 낮으로 본다. 게임 원본처럼 새로 열면 자동으로 돌아온다.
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

// 볼 수 있는 영상에는 재생 표시가, 아직 안 봤으면 빨간 점도 붙는다.
function FilmMark({ seen }: { seen?: boolean }) {
  return (
    <>
      <img className="ga-play" src={playMark} alt="" />
      {!seen && <img className="ga-dot" src={newDot} alt="" />}
    </>
  );
}

export function Explore() {
  const { key, state: request } = useLocation();
  const { origin, next: discoveryOrigin, onReturnLink } = useDiscoveryHistory();
  const navigate = useNavigate();
  const unread = useUnreadAwards();
  const { state, stars, next, openChapter, canPlay, cleared, completed } = useGameStore();
  const { t, title, tip, area: areaName, lang } = gameCopy(state.language);
  const times = t("times").split("/");
  const current = gameByCode(next)!;
  const requested = gameByCode(request?.code ?? request?.gameId ?? next);
  const [selected, select] = useState(() =>
    requested && canPlay(requested.code) ? requested : current,
  );
  const [panel, setPanel] = useState<"game" | "ending" | { target: Game; fromPlace?: boolean } | null>(() => {
    if (requested && !canPlay(requested.code)) return { target: requested, fromPlace: !!request?.placeId };
    return request?.placeId || request?.gameId ? "game" : null;
  });
  const finished = completed === games.length;
  const locked = typeof panel === "object" ? panel : null;
  const focused = locked?.target ?? selected;
  useEffect(() => {
    if (!panel) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !event.isComposing) setPanel(null);
    };
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [panel]);
  // 동네의 첫 게임 앞에 처음 도착하면 대사를 한 번 자동으로 연다.
  const [story, setStory] = useState<{ kind: "talk" | "comic"; chapter: number } | null>(() => {
    const { chapter, code } = selected;
    const arrived = !panel && games.find((g) => g.chapter === chapter)!.code === code;
    return arrived && !state.talked?.includes(chapter) ? { kind: "talk", chapter } : null;
  });
  useEffect(() => {
    if (story) seeStory(story.kind === "talk" ? "talked" : "watched", story.chapter);
  }, [story]);
  // 만화를 보는 동안에는 음악을 쉰다. 영상과 게임은 다른 화면이라 저절로 멈춘다.
  useMusic(state.sound && story?.kind !== "comic" ? mapSong : undefined);
  const map = useRef<HTMLDivElement>(null);
  const positioned = useRef(false);
  const point = useRef<HTMLButtonElement>(null);
  const endingPoint = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLElement>(null);
  // 맵은 아래에서 위로 이어진다. 한 번이라도 직접 위로 올려 보면 안내를 거둔다.
  const goUp = !state.guided?.includes("map") && !panel && !story && selected.chapter < chapters.length;
  const lowest = useRef(0);
  const [time, setTime] = useState(savedTime);
  const night = isNight(time);
  const [zone, setZone] = useState(selected.chapter);
  // 하위 화면에서 뒤로 오면 이 방문의 지도를 복원한다. 다른 곳에서 새로 연 지도는 자체 시작 지점을 쓴다.
  function rememberView() {
    if (map.current) window.history.replaceState({
      ...window.history.state, exploreView: { key, top: map.current.scrollTop, zone },
    }, "");
  }
  // 맵을 보는 중에 "자유 모드"를 켜고 끄면 고른 게임도 열린 동네에 맞춘다.
  useLayoutEffect(() => {
    if (finished && panel === "ending") setPanel(null);
    if (story && story.chapter > openChapter) setStory(null);
    if (selected.chapter > openChapter) {
      positioned.current = false;
      select(current);
      setPanel(null);
    } else if (locked && locked.target.chapter <= openChapter) {
      openGame(locked.target);
    }
  }, [openChapter, finished]);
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
    const saved = window.history.state?.exploreView;
    if (!positioned.current && map.current && saved?.key === key && Number.isFinite(saved.top)) {
      map.current.scrollTop = saved.top;
      setZone(saved.zone);
      placeMarkers(map.current);
    } else if (!positioned.current) center();
    else if (panel && panel !== "ending") reveal();
    positioned.current = true;
    window.addEventListener("resize", center);
    return () => window.removeEventListener("resize", center);
  }, [focused, panel]);
  function openGame(game: Game) {
    select(game);
    setZone(game.chapter);
    setPanel("game");
    // 게임에서 뒤로 오면 방금 선택한 지점으로 돌아간다. 지점마다 방문 기록을 쌓지 않는다.
    if (request?.code !== game.code || request?.placeId || request?.gameId)
      void navigate(paths.exploration, { replace: true, state: { code: game.code, discoveryOrigin: origin } });
  }
  return (
    <section className="ga-explore" lang={lang} data-node-id={locked ? "3188:12409" : "3188:12355"}>
      <div
        className="ga-scroll"
        ref={map}
        onClick={() => setPanel(null)}
        onScroll={(e) => {
          const el = e.currentTarget;
          placeMarkers(el);
          if (!el.scrollHeight) return;
          if (goUp) {
            lowest.current = Math.max(lowest.current, el.scrollTop);
            if (el.scrollTop < lowest.current - 120) seeGuide("map");
          }
          // 다른 구간까지 탐색한 뒤 화면 밖 게임의 시작 버튼이 남지 않도록 한다.
          const anchor = panel === "ending" ? endingPoint.current : point.current;
          if (panel && anchor) {
            const top = anchor.offsetTop - el.scrollTop;
            if (top + anchor.offsetHeight < 74 || top > el.clientHeight) setPanel(null);
          }
          const y = ((el.scrollTop + el.clientHeight * 0.45) / el.scrollHeight) * 3600;
          // 고른 게임이 화면에 보이면 그 동네 이름을 유지한다.
          const spot = point.current ? point.current.offsetTop - el.scrollTop : -1;
          const bottom = el.clientHeight - (popup.current?.offsetHeight ?? 0) - 20;
          setZone(panel && panel !== "ending" && spot > 70 && spot < bottom ? focused.chapter : chapterAt(y));
        }}
      >
        <div className="ga-land">
          <MapScenery night={night} color={state.color} />
          {openChapter < chapters.length && (
            <div
              aria-hidden="true"
              className="ga-fog"
              data-night={night || undefined}
              style={{ height: fogHeight(openChapter), "--fog-edge": fogEdge } as CSSProperties}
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
                  aria-label={title(g)}
                  ref={focused === g ? point : undefined}
                  aria-pressed={selected === g}
                  aria-expanded={!!panel && panel !== "ending" && focused === g}
                  aria-disabled={blocked}
                  style={mapPosition(g.code)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (blocked) {
                      setPanel({ target: g });
                      return;
                    }
                    openGame(g);
                  }}
                >
                  <img src={stagePicture(g.code, kind, false, state.color)} alt="" />
                  {selected === g && (
                    <img className="ga-ring" src={stagePicture(g.code, kind, true, state.color)} alt="" />
                  )}
                  {!blocked && (
                    <span className="ga-stage-stars">
                      {[1, 2, 3].map((i) => <Star key={i} size={24} won={i <= won} />)}
                    </span>
                  )}
                </button>
              );
            })}
            {chapters.flatMap((_, i) => {
              const chapter = i + 1;
              if (!games.some((g) => g.chapter === chapter && canPlay(g.code))) return [];
              return (["talk", "comic"] as const).map((kind) => {
                const { style, flipped } = bubbleSpot(kind, chapter);
                const seen = kind === "talk"
                  ? !!state.talked?.includes(chapter)
                  : !!state.watched?.includes(chapter) || !!state.viewedChapters?.includes(chapter);
                return (
                  <button
                    type="button"
                    className="ga-bubble"
                    key={kind + chapter}
                    aria-label={t(kind, areaName(chapter))}
                    data-new={!seen || undefined}
                    style={style}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPanel(null);
                      setStory({ kind, chapter });
                    }}
                  >
                    <img src={bubblePicture(kind, seen, flipped)} alt="" />
                    {!seen && <img className="ga-dot" src={newDot} alt="" />}
                  </button>
                );
              });
            })}
            <button type="button" className="ga-film" style={filmSpots.intro} aria-label={t("intro")}
              data-new={!state.films?.includes("intro") || undefined}
              onClick={() => { wakeSound(); navigate(paths.intro); }}>
              <span><img className="ga-peek" src="/v8/explore/film-intro.webp" alt="" /></span>
              <img src={filmFrames.open} alt="" />
              <FilmMark seen={state.films?.includes("intro")} />
            </button>
            <button type="button" className="ga-film" style={filmSpots.ending} ref={endingPoint} aria-expanded={finished ? undefined : panel === "ending"} aria-disabled={!finished}
              aria-label={finished ? t("ending") : t("toEnding", games.length - completed)}
              data-new={(finished && !state.films?.includes("ending")) || undefined}
              onClick={(e) => {
                if (finished) {
                  wakeSound();
                  rememberView();
                  return navigate(paths.ending, { state: { fromMap: true } });
                }
                e.stopPropagation();
                setPanel("ending");
              }}>
              <span>
                <img className={finished ? "ga-wave" : undefined} src={`/v8/explore/film-${finished ? "ending" : "locked"}.webp`} alt="" />
                {!finished && <b>{t("left", games.length - completed)}</b>}
              </span>
              <img src={finished ? filmFrames.open : filmFrames.locked} alt="" />
              {finished && <FilmMark seen={state.films?.includes("ending")} />}
            </button>
            {story?.kind !== "talk" && <Walker target={focused.code} color={state.color} />}
          </div>
        </div>
      </div>
      <header>
        <Link to={origin?.path ?? paths.base} aria-label={t(origin?.path === paths.customize ? "backToRoom" : origin ? "toDiscover" : "toBase")}
          onClick={onReturnLink}>
          <span className="v-back on-art" />
        </Link>
        <h1 key={zone}>{areaName(zone)}</h1>
        <span>
          <Star size={24} alt={t("star")} />
          {stars} / {maxStars}
        </span>
        <Link to={paths.gameList} onClick={rememberView} state={{ chapter: zone, discoveryOrigin }} aria-label={t("openList")}>
          <img src="/v8/map-list.svg" alt="" />
        </Link>
      </header>
      <div className="ga-map-tools">
        <button
          type="button"
          aria-label={t("time", times[time])}
          onClick={() => {
            savedTime = (time + 1) % times.length;
            setTime(savedTime);
          }}
        >
          {times[time]}
        </button>
      </div>
      {goUp && (
        <button
          type="button"
          className="ga-go-up"
          onClick={() => {
            const view = map.current!;
            view.scrollTo({ top: view.scrollTop - view.clientHeight * 0.6, behavior: "smooth" });
            seeGuide("map");
          }}
        >
          <LineIcon name="chevron-down" size={16} />
          {t("goUp")}
        </button>
      )}
      {panel === "ending" && !finished && (
        <article className="ga-popup" ref={popup}>
          <p role="status" className="ga-lock-notice">
            <LineIcon name="lock" size={16} />
            <strong>{t("endingLocked", games.length)}</strong>
          </p>
          <button className="v-btn" onClick={() => openGame(current)}>{t("current")}</button>
        </article>
      )}
      {!panel && (
        <Link className="ga-book" onClick={rememberView} to={paths.collection} aria-label={t("book") + (unread.size ? " NEW" : "")} data-new={unread.size > 0 || undefined}>
          <span>
            {t("book")}
            <Star size={38} />
          </span>
          <i aria-hidden="true" onAnimationEnd={twinkleLater}><b /><b /><b /></i>
        </Link>
      )}
      {locked && (
        <article className="ga-popup" ref={popup}>
          <LockNotice {...locked} />
          <button className="v-btn" onClick={() => openGame(current)}>{t("current")}</button>
        </article>
      )}
      {panel === "game" && canPlay(selected.code) && (
        <article className="ga-popup" ref={popup}>
          <h2>
            {title(selected)}
            <Stars count={state.best[selected.code] ?? 0} size={24} label={t("stars", state.best[selected.code] ?? 0)} />
          </h2>
          <p>{tip(selected)}</p>
          <Link to={href.tutorial(selected.code)} state={{ from: paths.exploration, discoveryOrigin }} className="v-btn">
            {t("go")}
          </Link>
        </article>
      )}
      {story?.kind === "talk" && (
        <Talk chapter={story.chapter} color={state.color} language={state.language} sound={state.sound} onDone={() => setStory(null)} />
      )}
      {story?.kind === "comic" && (
        <ComicStrip chapter={story.chapter} language={state.language} sound={state.sound} lastHint="back" onDone={() => setStory(null)} />
      )}
    </section>
  );
}
