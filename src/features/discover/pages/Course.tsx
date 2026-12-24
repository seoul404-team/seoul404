import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { Missing } from "../../../shared/ui/Missing";
import { areas, byId, districtPhotos, photoIntent, previewIntent, Row, Thumb, title, useTravel, type Place } from "../../places";
import { caption, courses, courseStops, isWalkingCourse, walkingCourses, type WalkingCourse } from "../data/courses";
import { publicPoints, useDiscoveryPoints } from "../data/discoveryPoints";
import { useMapSize } from "../hooks/useMapSize";
import { courseMapStops, courseMapView, coursePreview } from "../model/courseMap";
import { project, tileSize, visibleTiles } from "../model/streetMap";
import { CourseMapOverlay } from "../ui/CourseMapOverlay";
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

function WalkingMap({ stops, mapState }: { stops: Place[]; mapState: { mapArea: string; area: string; course: string } }) {
  const points = useDiscoveryPoints();
  const { ref, size } = useMapSize(coursePreview);
  const pins = courseMapStops(stops, points);
  const view = courseMapView(pins, size, 22, size.height - 22);
  if (!view) return null;
  return <div className="walking-map" ref={ref}>
    <Link className="walking-map-tiles" aria-label={title(mapState.area) + " 코스 지도 열기"} to={paths.discover} state={mapState}>
      {visibleTiles(view, size).map(({ src, left, top }) =>
        <img key={src} src={src} alt="" width={tileSize} height={tileSize} draggable={false}
          style={{ left, top }} onError={e => { e.currentTarget.hidden = true; }} />
      )}
    </Link>
    <CourseMapOverlay view={view} size={size} stops={pins} separate renderPin={({ place, number, label, style, className }) =>
      <Link key={place.id} className={className} style={style} aria-label={label} to={paths.discover}
        state={{ ...mapState, focus: place.id }} {...previewIntent(place)}><span>{number}</span></Link>
    } />
  </div>;
}

export function Course() {
  const { courseId } = useParams();
  const { state } = useLocation();
  const { locked } = useTravel();
  if (!courseId || !Object.hasOwn(courses, courseId)) return <Missing />;
  const id = courseId as keyof typeof courses;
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
  if (!isWalkingCourse(id)) {
    return (
      <article className="tv-course theme-course">
        <Header title={courses[id].name} back={paths.discover} />
        <h2>{areaName} · {stops.length}곳</h2>
        {stops.map((place) => (
          <Row key={place.id} place={place} locked={locked(place)} course />
        ))}
        {districtLink}
      </article>
    );
  }
  const course: WalkingCourse = walkingCourses[id];
  const { schedule } = course;
  const near = course.near ? byId(course.near) : undefined;
  const mapState = { mapArea: first.area, area: first.area, course: id };
  function stopLink(place: Place) {
    if (locked(place)) return { to:href.district(place.area), state:{ lockedPin:place.id } };
    return {
      to:paths.discover,
      state:{ mapArea:place.area, area:place.area, focus:place.id, detail:!!place.game,
        course: place.game ? undefined : mapState.course },
      ...previewIntent(place),
    };
  }
  const actions = (
    <div className="tv-actions">
      <Link className="v-btn light" to={paths.discover} state={mapState}>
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
  if (!schedule) {
    return (
      <article className="tv-course walking-course">
        <Header title={course.name} back={paths.discover} />
        <WalkingMap stops={stops.filter(p => !locked(p))} mapState={mapState} />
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
    <article className="tv-course scheduled-course">
      <Header title={course.name} back={paths.discover} />
      <WalkingMap stops={stops.filter(p => !locked(p))} mapState={mapState} />
      <div className="tv-metrics">
        <span>{schedule.duration}</span>
        <span>장소 {stops.length}곳</span>
        {schedule.walk && <span>{schedule.walk}</span>}
      </div>
      <h2>{schedule.heading}</h2>
      {stops.map((p, i) => (
        <div className="tv-stop" key={p.id}>
          <strong>
            <time>{schedule.times[p.id]}</time>
            {i < stops.length - 1 && schedule.walkAfter?.[p.id] && <small>도보 {schedule.walkAfter[p.id]}분</small>}
          </strong>
          <Link className="tv-row" {...stopLink(p)}>
            <Thumb place={p} locked={locked(p)} />
            <div><strong>{locked(p) ? p.hint : p.name}</strong><p>{locked(p) ? p.category : caption(p)}</p></div>
            <span className="tv-next" />
          </Link>
        </div>
      ))}
      {schedule.finish && <p>{schedule.finish}</p>}
      {near && (
        <Link className="tv-near" {...stopLink(near)}>
          코스 근처 숨은 명소 · {locked(near) ? near.hint : near.name} ›
        </Link>
      )}
      {actions}
    </article>
  );
}
