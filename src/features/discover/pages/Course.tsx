import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { Missing } from "../../../shared/ui/Missing";
import { areas, byId, districtPhotos, photoIntent, previewIntent, Row, Thumb, title, useTravel, type Place } from "../../places";
import { caption, courses, courseStops, namsanCoursePins } from "../data/courses";
import { publicPoints } from "../data/publicPoints";
import { project, tileSize, viewport, visibleTiles } from "../model/streetMap";
import "./course.scss";

function walkingDirections(place: Place) {
  const point = publicPoints.get(place.id);
  if (!point) return place.mapUrl;
  // 네이버지도 웹의 목적지 좌표는 Web Mercator 미터 단위다. 출발지는 사용자가 직접 고른다.
  const { x, y } = project(point, 0);
  const scale = 40075016.686 / tileSize;
  const destination = [(x - tileSize / 2) * scale, (tileSize / 2 - y) * scale, encodeURIComponent(place.name)];
  return "https://map.naver.com/p/directions/-/" + destination.join(",") + ",,/-/walk";
}

function WalkingMap({ first }: { first: Place }) {
  const point = publicPoints.get(first.id);
  if (!point) return null;
  const x = (viewport.width - 382) / 2;
  const y = (viewport.height - 150) / 2;
  return <Link className="walking-map" aria-label={title(first.area) + " 지도"}
    to={paths.discover} state={{ mapArea:first.area, area:first.area }}>
    {visibleTiles(project(point, 16)).map(({ src, left, top }) =>
      left + tileSize > x && top + tileSize > y && left < x + 382 && top < y + 150 &&
      <img key={src} src={src} alt="" width={tileSize} height={tileSize} draggable={false}
        style={{ left:left - x, top:top - y }} onError={e => { e.currentTarget.hidden = true; }} />
    )}
    <small>© OpenStreetMap contributors</small>
  </Link>;
}

export function Course() {
  const { courseId } = useParams();
  const { state } = useLocation();
  const { locked } = useTravel();
  if (!courseId || !Object.hasOwn(courses, courseId)) return <Missing />;
  const id = courseId as keyof typeof courses;
  const course = courses[id];
  const stops = courseStops(id, areas.includes(state?.area) ? state.area : undefined);
  if (!stops.length) return <Missing />;
  const first = stops[0];
  const areaName = title(first.area);
  const districtLink = (
    <Link className="v-btn light" to={href.district(first.area)} {...photoIntent(districtPhotos[first.area])}>
      {areaName} 둘러보기
    </Link>
  );
  // 테마별 추천 장소는 이동 경로나 소요 시간이 정해져 있지 않다.
  if (courseId === "rain" || courseId === "hidden") {
    return (
      <article className="tv-course theme-course">
        <Header title={course.name} back={paths.discover} />
        <h2>{areaName} · {stops.length}곳</h2>
        {stops.map((place) => (
          <Row key={place.id} place={place} locked={locked(place)} course />
        ))}
        {districtLink}
      </article>
    );
  }
  const near = "near" in course ? byId(course.near) : undefined;
  function stopLink(place: Place) {
    if (locked(place)) return { to:href.district(place.area), state:{ lockedPin:place.id } };
    return {
      to:paths.discover,
      state:{ mapArea:place.area, area:place.area, focus:place.id, detail:!!place.game },
      ...previewIntent(place),
    };
  }
  const actions = (
    <div className="tv-actions">
      <Link className="v-btn light" to={paths.discover} state={{ mapArea:first.area, area:first.area }}>
        발견 지도에서 보기
      </Link>
      {!locked(first) && !first.visitOnHold && (
        <a className="v-btn" href={walkingDirections(first)} target="_blank" rel="noopener noreferrer"
          title={first.name + "까지 걸어서 가는 길"}>
          네이버지도 길찾기
        </a>
      )}
    </div>
  );
  // 4046:115950 · 망원동은 산책 순서를, 4046:143649 남산은 시간표를 보여준다.
  if (courseId === "mangwon") {
    return (
      <article className="tv-course walking-course">
        <Header title={course.name} back={paths.discover} />
        <WalkingMap first={first} />
        <h2>{stops.length}곳을 걸어서 돌아봐요</h2>
        <ol>
          {stops.map((place, index) => (
            <li key={place.id}>
              <Link className="seoul-row seoul-row--list" {...stopLink(place)}>
                <span className="seoul-row-art"><Thumb place={place} locked={locked(place)} /></span>
                <div>
                  <strong>{locked(place) ? place.hint : place.name}</strong>
                  <p>{locked(place) ? place.category : caption(place)}</p>
                </div>
                <span className="walking-number">{index + 1}</span>
              </Link>
            </li>
          ))}
        </ol>
        {near && (
          <Link className="tv-near" {...stopLink(near)}>
            코스 근처 숨은 명소 · {locked(near) ? near.hint : near.name}　›
          </Link>
        )}
        {actions}
      </article>
    );
  }
  return (
    <article className="tv-course">
      <Header title={course.name} back={paths.discover} />
      <div className="tv-course-map">
        <svg viewBox="0 0 382 150" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            points={namsanCoursePins.slice(0, stops.length).join(" ")}
            stroke="#adadb2"
            strokeDasharray="6 4"
            fill="none"
            strokeWidth="2"
          />
        </svg>
        {stops.map((p, i) => (
          <Link
            key={p.id}
            {...stopLink(p)}
            aria-label={locked(p) ? p.hint : p.name}
            style={{ left: (namsanCoursePins[i][0] / 382) * 100 + "%", top: namsanCoursePins[i][1] }}
          >
            {i + 1}
          </Link>
        ))}
      </div>
      <div className="tv-metrics">
        <span>총 6시간 30분</span>
        <span>장소 {stops.length}곳</span>
        <span>걷기 약 45분</span>
      </div>
      <h2>하루 일정</h2>
      {stops.map((p, i) => (
        <div className="tv-stop" key={p.id}>
          <strong>
            {["10:00", "11:20", "12:25", "13:00", "15:00"][i]}
            {i < 4 && <small>도보 {[20, 3, 5, 15][i]}분</small>}
          </strong>
          <Link className="tv-row" {...stopLink(p)}>
            <Thumb place={p} locked={locked(p)} />
            <div><strong>{locked(p) ? p.hint : p.name}</strong><p>{locked(p) ? p.category : caption(p)}</p></div>
            <span className="tv-next" />
          </Link>
        </div>
      ))}
      <p>회현역 4번 출구까지 걸어서 8분</p>
      {near && (
        <Link className="tv-near" {...stopLink(near)}>
          코스 근처 숨은 명소 · {locked(near) ? near.hint : near.name} ›
        </Link>
      )}
      {actions}
    </article>
  );
}
