import { Link, useLocation, useNavigate, useParams, type RouteObject } from "react-router";
import { href, paths } from "../../shared/navigation/paths";
import { chapters, useGameStore } from "../store";
import { Header, Missing } from "../ui";
import { areas, filters, places, unlock, type Place } from "./catalog";
import { Guide, GuideList } from "./guides";
import "./travel.scss";

const title = (id: string) => chapters[areas.indexOf(id)];
const byId = (id: string) => places.find((p) => p.id === id);
const kind = (place: Place) => (place.game ? "숨은 명소" : "유명한 곳");
const asset = (id: string) => "/v8/travel/" + id + ".png";

function useTravel() {
  const { state, update, cleared } = useGameStore();
  const navigate = useNavigate();
  const saved = (id: string) => state.saved.includes(id);
  const toggle = (id: string) =>
    update({
      saved: saved(id) ? state.saved.filter((key) => key !== id) : [...state.saved, id],
    });
  const locked = (p: Place) => !!p.game && !cleared(p.game);
  const back = () =>
    window.history.state?.idx > 0 ? navigate(-1) : navigate(paths.discover, { replace: true });
  return { saved, toggle, locked, back };
}

function Cover({ place, area }: { place?: Place; area: string }) {
  const { back, saved, toggle } = useTravel();
  const src = place
    ? place.banner
      ? asset(place.id + "-banner")
      : place.thumb
    : asset(["namsan", "market", "comfortable-banner", "park-banner", "street"][areas.indexOf(area)]);
  return (
    <div className="tv-cover">
      <img src={src} alt="" />
      <button aria-label="뒤로" onClick={back}>
        <img src="/v8/travel/back.svg" alt="" />
      </button>
      {place ? (
        <button
          aria-label={saved(place.id) ? "저장 취소" : "저장하기"}
          aria-pressed={saved(place.id)}
          onClick={() => toggle(place.id)}
        >
          <img src="/v8/travel/mark.svg" alt="" />
        </button>
      ) : (
        <Link to="/my/saved" aria-label="저장한 곳">
          <img src="/v8/travel/mark.svg" alt="" />
        </Link>
      )}
    </div>
  );
}

function Thumb({ place, locked }: { place: Place; locked: boolean }) {
  const silhouette = locked && place.area === "namsan";
  return (
    <img
      className={"tv-thumb" + (locked ? " locked" : "") + (silhouette ? " silhouette" : "")}
      alt=""
      src={silhouette ? asset(place.id + "-locked") : place.thumb}
    />
  );
}

function Row({
  place,
  locked,
  simple,
  course,
  filter,
}: {
  place: Place;
  locked: boolean;
  simple?: boolean;
  course?: boolean;
  filter?: string;
}) {
  const category = simple && place.clue ? place.clue.split(" · ")[1] : place.category;
  return (
    <Link className={"tv-row" + (locked ? " muted" : "")} to={href.place(place.id)} state={{ filter }}>
      <Thumb place={place} locked={locked} />
      <div>
        <strong>{locked ? place.hint : place.name}</strong>
        <p>{locked ? category + " · " + unlock(place) : place.info}</p>
      </div>
      {course ? (
        <span className="tv-next" />
      ) : (
        <span className="tv-badge">{locked ? "잠김" : kind(place)}</span>
      )}
    </Link>
  );
}

function District({ area }: { area: string }) {
  const { locked } = useTravel();
  const district = places.filter((p) => p.area === area);
  if (!district.length) return <Missing />;
  const available = district.filter((p) => !locked(p)).length;
  const famous = district.filter((p) => !p.game);
  const hidden = district.filter((p) => p.game);
  const order = ["ilmi", "jinsoa", "jamdubong", "dasan", "cliff", "lp"];
  if (area === "namsan") hidden.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const chapter = areas.indexOf(area) + 1;
  return (
    <article className="tv-district">
      <Cover area={area} />
      <div className="tv-surface">
        <Link to={paths.placeList} state={{ area }} className="tv-title">
          <h1>{title(area)}</h1>
          <span>
            열린 곳 {available} / {district.length}
          </span>
          <span className="tv-next" />
        </Link>
        <div className="tv-progress">
          <span style={{ width: (available / district.length) * 100 + "%" }} />
        </div>
        {famous.length > 0 && (
          <>
            <h2>
              유명한 곳 {famous.length}
              <small>바로 볼 수 있어요</small>
            </h2>
            <div className="tv-gallery">
              {famous.map((p) => (
                <Link to={href.place(p.id)} key={p.id}>
                  <Thumb place={p} locked={false} />
                  {p.name}
                </Link>
              ))}
            </div>
          </>
        )}
        <h2>
          숨은 명소 {hidden.length}
          <small>게임을 깨면 열려요</small>
        </h2>
        {hidden.map((p) => (
          <Row place={p} key={p.id} locked={locked(p)} simple />
        ))}
        <footer>
          <Link className="v-btn" to={paths.gameList} state={{ chapter }}>
            {title(area)} 게임하러 가기
          </Link>
        </footer>
      </div>
    </article>
  );
}

function DistrictPage() {
  const { districtId } = useParams();
  return <District area={districtId ?? ""} />;
}

function PlaceList({ savedOnly = false }: { savedOnly?: boolean }) {
  const { state } = useLocation();
  const { locked, saved } = useTravel();
  const area = savedOnly ? "all" : (state?.area ?? "namsan");
  const filter = savedOnly ? "저장한 곳" : (state?.filter ?? "전체");
  const all = places.filter((p) => area === "all" || p.area === area);
  const list = all.filter((p) => {
    if (filter === "저장한 곳") return saved(p.id);
    if (filter === "숨은 명소") return p.game;
    return filter === "전체" || p.tags.includes(filter);
  });
  return (
    <article className="tv-list">
      <div className="tv-list-head">
        <Header
          title={savedOnly ? "저장한 곳" : "장소 목록"}
          back={savedOnly ? paths.my : paths.discover}
          right={
            savedOnly
              ? list.length + "곳"
              : "열린 곳 " + all.filter((p) => !locked(p)).length + " / " + all.length
          }
        />
        {!savedOnly && (
          <nav className="tv-filters" aria-label="장소 필터">
            {filters.map((f) => (
              <Link
                to={paths.placeList}
                replace
                state={{ area, filter: f }}
                key={f}
                aria-current={filter === f}
                onClick={(e) => e.currentTarget.closest(".viewport")?.scrollTo(0, 0)}
              >
                {f}
              </Link>
            ))}
          </nav>
        )}
      </div>
      {list.map((p) => (
        <Row key={p.id} place={p} locked={locked(p)} filter={filter} />
      ))}
      {!list.length && (
        <div className="tv-empty">
          <p>{filter === "저장한 곳" ? "아직 저장한 곳이 없어요" : "이 조건에 맞는 곳이 없어요"}</p>
        </div>
      )}
      <Link className="v-btn" to={paths.discover} state={{ area, filter }}>
        지도에서 보기
      </Link>
    </article>
  );
}

function MapActions({ place, summary }: { place: Place; summary?: boolean }) {
  const { saved, toggle } = useTravel();
  const state = { area: place.area, placeId: place.id, filter: useLocation().state?.filter };
  return (
    <div className="tv-actions">
      {summary && (
        <button className="v-btn soft" onClick={() => toggle(place.id)} aria-pressed={saved(place.id)}>
          {saved(place.id) ? "저장 취소" : "저장하기"}
        </button>
      )}
      <Link className={"v-btn " + (summary ? "soft" : "light")} to={paths.discover} state={state}>
        지도에서 보기
      </Link>
      <Link className="v-btn" to={paths.discover} state={{ ...state, directions: true }}>
        길찾기
      </Link>
    </div>
  );
}

function PlacePage({ detail = false }: { detail?: boolean }) {
  const { placeId } = useParams();
  const { state } = useLocation();
  const place = byId(placeId ?? "");
  const { locked, back } = useTravel();
  if (!place) return <Missing />;
  const p = place;
  if (p.game && locked(p))
    return (
      <div className="tv-overlay">
        <div inert>
          <District area={p.area} />
        </div>
        <button className="tv-dim" aria-label="닫기" onClick={back} />
        <section className="tv-sheet tv-lock">
          <button className="tv-handle" onClick={back} aria-label="닫기" />
          <Thumb place={p} locked />
          <h1>{p.hint}</h1>
          <p>
            {p.clue ?? title(p.area) + " · " + p.category}
            <br />
            {unlock(p)}
          </p>
          <Link className="v-btn" to={href.tutorial(p.game)}>
            게임으로 열기
          </Link>
          <small>정확한 위치와 이름은 게임을 깨면 보여요</small>
        </section>
      </div>
    );
  const heading = (
    <div className="tv-title">
      <h1>{p.name}</h1>
      <span className="tv-badge">{kind(p)}</span>
    </div>
  );
  const tip = p.guide ? <Link to={href.guide(p.guide)}>{p.tip} ›</Link> : p.tip;
  if (!detail)
    return (
      <div className="tv-summary">
        <button className="tv-map-back" onClick={back} aria-label="닫기">
          <span>
            {title(p.area)} · {p.name}
          </span>
        </button>
        <section className="tv-sheet">
          <Link to={href.place(p.id) + "/detail"} state={state} aria-label={p.name + " 상세 보기"}>
            <span className="tv-handle" />
            {heading}
            <p>{p.info}</p>
            <img className="tv-preview" src={p.banner ? asset(p.id + "-preview") : p.thumb} alt="" />
          </Link>
          {p.hours && (
            <div className="tv-hours">
              <h2>영업시간</h2>
              {p.hours}
            </div>
          )}
          <h2>가는 법</h2>
          <p>{p.access ?? p.directions}</p>
          <h2>{p.guide ? "여기서 쓰는 팁" : "한 줄 설명"}</h2>
          <p>{p.guide ? tip : (p.summary ?? p.hint)}</p>
          <MapActions place={p} summary />
        </section>
      </div>
    );
  const details = [
    ["star", "왜 좋은지", p.reason ?? p.hint],
    ["pin", "가는 법", p.directions],
    ["clock", "영업시간", p.detailHours ?? p.hours],
    ["bulb", "여기서 쓰는 팁", tip],
  ] as const;
  return (
    <article className="tv-detail">
      <Cover area={p.area} place={p} />
      <div className="tv-surface">
        {heading}
        <p>{p.location ?? p.info}</p>
        <div className="tv-facts">
          {details.map(
            ([id, label, text]) =>
              text && (
                <div key={id}>
                  <img alt="" src={"/v8/travel/" + id + ".svg"} />
                  <div>
                    <h2>{label}</h2>
                    <p>{text}</p>
                  </div>
                </div>
              ),
          )}
        </div>
        <MapActions place={p} />
      </div>
    </article>
  );
}

const coursePins = [
  [318, 42],
  [112, 46],
  [138, 74],
  [204, 104],
  [46, 86],
];
const courses = {
  namsan: {
    name: "남산 하루 코스",
    ids: ["hanok", "tonkatsu", "cable", "tower", "piknic"],
    near: "jamdubong",
  },
  mangwon: { name: "망원동 반나절 코스", ids: ["market", "river", "street"], near: "hotteok" },
  rain: {
    name: "비 오는 날 가기 좋은 곳",
    ids: ["library", "comfortable", "piknic", "lp", "books"],
    near: "",
  },
};

function Course() {
  const { courseId } = useParams();
  const { locked } = useTravel();
  const course = courses[courseId as keyof typeof courses];
  if (!course?.ids) return <Missing />;
  const stops = course.ids.map((id) => byId(id)!);
  const near = byId(course.near);
  const timed = courseId === "namsan";
  return (
    <article className="tv-course">
      <Header title={course.name} back={paths.discover} />
      <div className="tv-course-map">
        <svg viewBox="0 0 382 150" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            points={coursePins.slice(0, stops.length).join(" ")}
            stroke="#adadb2"
            strokeDasharray="6 4"
            fill="none"
            strokeWidth="2"
          />
        </svg>
        {stops.map((p, i) => (
          <Link
            key={p.id}
            to={href.place(p.id)}
            aria-label={locked(p) ? p.hint : p.name}
            style={{ left: (coursePins[i][0] / 382) * 100 + "%", top: coursePins[i][1] }}
          >
            {i + 1}
          </Link>
        ))}
      </div>
      <div className="tv-metrics">
        {timed && <span>총 6시간 30분</span>}
        <span>장소 {stops.length}곳</span>
        {timed && <span>걷기 약 45분</span>}
      </div>
      <h2>{timed ? "하루 일정" : course.name}</h2>
      {stops.map((p, i) => (
        <div className="tv-stop" key={p.id}>
          <strong>
            {timed ? ["10:00", "11:20", "12:25", "13:00", "15:00"][i] : i + 1}
            {timed && i < 4 && <small>도보 {[20, 3, 5, 15][i]}분</small>}
          </strong>
          <Row place={p} locked={locked(p)} course />
        </div>
      ))}
      {timed && <p>회현역 4번 출구까지 걸어서 8분</p>}
      {near && (
        <Link className="tv-near" to={href.place(near.id)}>
          코스 근처 숨은 명소 · {locked(near) ? near.hint : near.name} ›
        </Link>
      )}
      <MapActions place={stops.find((p) => !locked(p)) ?? stops[0]} />
    </article>
  );
}

export const TravelRoutes: RouteObject[] = [
  { path: paths.district, Component: DistrictPage },
  { path: paths.placeList, Component: PlaceList },
  { path: paths.place, Component: PlacePage },
  { path: paths.place + "/detail", element: <PlacePage detail /> },
  { path: paths.course, Component: Course },
  { path: paths.guides, Component: GuideList },
  { path: paths.guide, Component: Guide },
  { path: "/my/saved", element: <PlaceList savedOnly /> },
];
