import { Link, useLocation, useNavigate } from "react-router";
import { href, paths } from "../shared/navigation/paths";
import { chapters, games, useGameStore } from "./store";
import { areas, filters, places, unlock, type Place } from "./travel/catalog";
import "./map.scss";

const points = [
  [35, 12],
  [92, 10],
  [9.3, 75.5],
  [30.2, 70],
  [63.3, 92.6],
  [60, 33],
];
const courses = [
  ["namsan", "남산 하루 코스", "한옥마을 → 돈까스 → 케이블카 → 타워 → 피크닉"],
  ["rain", "비 오는 날 가기 좋은 곳", "도서관, 카페, LP 상가 등 5곳"],
  ["mangwon", "망원동 반나절 코스", "망원시장 → 망원한강공원 → 망리단길"],
];

export function Popo({ color }: { color: number }) {
  return (
    <span className="v-popo">
      <img alt="" src="/v8/popo.svg" />
      {color > 0 && (
        <span style={{ backgroundColor: ["", "#ff7300", "#ff3baa", "#d4fc4f", "#8b3fff"][color] }} />
      )}
    </span>
  );
}

// Figma 3455:51401, 51985, 52375. 지도 위치는 시안 좌표, 경로 안내는 로컬 예시입니다.
export function Discover() {
  const loc = useLocation().state;
  const navigate = useNavigate();
  const { state, cleared, stamps } = useGameStore();
  const active = places.find((p) => p.id === loc?.placeId);
  const area = active?.area ?? (areas.includes(loc?.area) ? loc.area : "namsan");
  const chapter = areas.indexOf(area);
  const filter = filters.includes(loc?.filter) ? loc.filter : "전체";
  const all = places.filter((p) => p.area === area);
  const locked = (p: Place) => p.game && !cleared(p.game);
  const list = all.filter(
    (p) =>
      filter === "전체" ||
      (filter === "숨은 명소"
        ? p.game
        : filter === "저장한 곳"
          ? state.saved.includes(p.id)
          : p.tags.includes(filter)),
  );
  const overview = filter === "전체" && !active;
  const pins = overview ? list.filter((p) => p.game).slice(0, 5) : list.slice(0, 6);
  const hidden = active && locked(active);
  const move = (s: object, replace = true) => navigate(paths.discover, { state: s, replace });
  const select = (p: Place) => move({ area, filter, placeId: p.id }, false);
  const game = games.find((g) => g.code === active?.game);
  const nextCourse = chapter === 1 ? [courses[2], courses[1]] : courses.slice(0, 2);
  return (
    <section className="dm-map" aria-label="서울 발견 지도">
      <Link to={href.district(area)} className="dm-head">
        <span>현재위치</span>
        <h1>{chapters[chapter]}</h1>
        <small>
          열린 곳 {all.filter((p) => !locked(p)).length} / {all.length}
        </small>
      </Link>
      <nav className="dm-filters" aria-label="장소 필터">
        {filters.map((f) => (
          <button
            key={f}
            aria-pressed={filter === f}
            onClick={(e) => {
              move({ area, filter: f });
              e.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
            }}
          >
            {f}
          </button>
        ))}
      </nav>
      <div className="dm-pins">
        {active ? (
          <button
            className="dm-selected"
            onClick={() => move({ area, filter })}
            aria-label="장소 선택 해제"
          >
            {hidden ? "?" : active.name}　×
          </button>
        ) : (
          pins.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => select(p)}
              className={"dm-point" + (locked(p) ? "" : " open")}
              aria-label={locked(p) ? "숨은 명소 · " + p.hint : p.name}
              style={{ left: points[i][0] + "%", top: points[i][1] + "%" }}
            >
              {locked(p) ? "?" : <img src={p.thumb} alt="" />}
            </button>
          ))
        )}
        {overview && (
          <Link className="dm-area" to={href.district(area)}>
            <b>{stamps.length}/5</b>
            <span>{chapters[chapter]}</span>
          </Link>
        )}
        {!active && (
          <Link className="dm-cat" to={paths.exploration} aria-label="포포와 게임 탐사 시작">
            <Popo color={state.color} />
          </Link>
        )}
        <Link className="dm-guide" to={paths.guides}>
          여행 가이드
        </Link>
        <button
          className="dm-locate"
          onClick={() => {
            move({});
            document.querySelector(".dm-filters")?.scrollTo(0, 0);
          }}
          aria-label="내 위치로 돌아가기"
        >
          <span />
        </button>
      </div>
      {active ? (
        <article className="dm-sheet dm-place">
          <button onClick={() => move({ area, filter })} aria-label="요약 닫기">
            ×
          </button>
          <h2>{hidden ? active.hint : active.name}</h2>
          <p>
            {chapters[chapter]} · {active.category}
          </p>
          <p>
            {hidden ? unlock(active) : loc.directions ? active.directions : (active.hours ?? active.hint)}
          </p>
          <div>
            <Link to={href.place(active.id)} className="v-btn soft">
              정보 보기
            </Link>
            {hidden && game ? (
              <Link className="v-btn" to={href.tutorial(game.code)}>
                게임하러 가기
              </Link>
            ) : (
              <button className="v-btn" onClick={() => move({ ...loc, directions: !loc.directions })}>
                {loc.directions ? "안내 닫기" : "길찾기"}
              </button>
            )}
          </div>
        </article>
      ) : (
        <article className="dm-sheet">
          <header>
            <h2>{overview ? "이런 곳 어때요?" : filter + " " + list.length + "곳"}</h2>
            <Link to={paths.placeList} state={{ area, filter }}>
              더보기 ›
            </Link>
          </header>
          <div className="dm-tiles">
            {overview ? (
              nextCourse.map(([slug, title, info]) => (
                <Link key={slug} to={href.course(slug)}>
                  <strong>{title}</strong>
                  <span>{info}</span>
                </Link>
              ))
            ) : list.length ? (
              list.map((p) => (
                <button key={p.id} onClick={() => select(p)}>
                  <strong>{locked(p) ? "숨은 명소" : p.name}</strong>
                  <span>{p.hint}</span>
                </button>
              ))
            ) : (
              <p>
                {filter === "저장한 곳" ? "이 동네에 저장한 곳이 없어요" : "이 조건에 맞는 곳이 없어요"}
              </p>
            )}
          </div>
          <Link className="v-btn" to={paths.placeList} state={{ area, filter }}>
            목록으로 보기
          </Link>
        </article>
      )}
    </section>
  );
}
