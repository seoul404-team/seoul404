import { LineIcon } from "../../../shared/ui/LineIcon";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { Header } from "../../../shared/ui/Header";
import { Missing } from "../../../shared/ui/Missing";
import { areas, byId, CardPhoto, PlaceVisual, previewIntent, Thumb, title, unlock, useTravel, type Place } from "../../places";
import { caption, courses, courseStops, isWalkingCourse, walkingCourses, type WalkingCourse } from "../data/courses";
import { publicPoints, useDiscoveryPoints } from "../data/discoveryPoints";
import { useMapSize } from "../hooks/useMapSize";
import { courseMapStops, courseMapView, coursePreview } from "../model/courseMap";
import { project, tileSize } from "../model/streetMap";
import { CourseMapOverlay } from "../ui/CourseMapOverlay";
import { Tiles } from "../ui/Tiles";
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

function WalkingMap({ stops, mapState }: { stops: Place[]; mapState: { mapArea: string; area: string; course?: string } }) {
  const { tr, fill } = useDiscoveryCopy();
  const points = useDiscoveryPoints();
  const route = !!mapState.course;
  const { ref, size } = useMapSize(coursePreview);
  const pins = courseMapStops(stops, points);
  const view = courseMapView(pins, size, 22, size.height - 22);
  if (!view) return null;
  return <div className="walking-map" ref={ref}>
    <Link className="walking-map-tiles" aria-label={fill("{} 코스 지도 열기", tr(title(mapState.area)))} to={paths.discover} state={mapState}>
      <Tiles view={view} size={size} preview />
    </Link>
    <CourseMapOverlay view={view} size={size} stops={pins} separate route={route} renderPin={({ place, number, label, style, className }) =>
      <Link key={place.id} className={className} style={style} aria-label={route ? label : tr(place.name)} to={paths.discover}
        state={{ ...mapState, focus: place.id }} {...previewIntent(place)}>{route ? <span>{number}</span> : <PlaceVisual place={place} className="theme-pixel" alt="" draggable={false} />}</Link>
    } />
  </div>;
}

// 테마 코스는 지도 아래에 열린 곳을 먼저, 잠긴 곳을 나중에 보여 준다. 순서가 없으므로 번호 대신 지도 핀과 같은 도트를 쓴다.
function ThemeCourse({ id, stops }: { id: "rain" | "hidden"; stops: Place[] }) {
  const { tr, fill, lang, unlockText, back } = useDiscoveryCopy();
  const { locked } = useTravel();
  const { key } = useLocation();
  const { next: discoveryOrigin } = useDiscoveryHistory();
  const { area } = stops[0];
  const areaName = tr(title(area));
  const open = stops.filter(p => !locked(p));
  const closed = stops.filter(locked);
  const count = (text: string, first: string | number) => fill(text, first).replace("{}", String(stops.length));
  return (
    <article lang={lang} className="tv-course theme-course">
      <Header title={fill(courses[id].name, areaName)} backLabel={back} back={paths.discover} />
      {open.length > 0 && <WalkingMap stops={open} mapState={{ mapArea: area, area }} />}
      <h2>{id === "rain" ? count("{} 실내 {}곳이에요", areaName) : count("{} / {}곳 열었어요", open.length)}</h2>
      <ul>
        {[...open, ...closed].map((place, index) => {
          const shut = index >= open.length;
          return <li key={place.id}>
            <Link to={href.place(place.id)} state={{ listKey: shut ? key : undefined }} data-locked={shut} {...previewIntent(place, shut)}>
              {shut ? <span className="theme-art"><Thumb place={place} locked /></span> : <CardPhoto place={place} className="theme-art" />}
              <div>
                <strong>{tr(shut ? place.hint : place.name)}</strong>
                <small>{shut ? unlockText(unlock(place), place.game, place.minStars) : tr(place.summary ?? "")}</small>
              </div>
              {shut ? <LineIcon name="lock" size={16} /> : <PlaceVisual place={place} className="theme-pixel" alt="" />}
            </Link>
          </li>;
        })}
      </ul>
      {closed.length > 0
        ? <Link className="v-btn" to={paths.gameList} state={{ chapter: areas.indexOf(area) + 1, discoveryOrigin }}>{fill("{} 게임하러 가기", areaName)}</Link>
        : <Link className="v-btn light" to={href.district(area)}>{fill("{} 둘러보기", areaName)}</Link>}
    </article>
  );
}

export function Course() {
  const copy = useDiscoveryCopy();
  const { tr, fill, lang } = copy;
  const { courseId } = useParams();
  const { state } = useLocation();
  const { locked } = useTravel();
  if (!courseId || !Object.hasOwn(courses, courseId)) return <Missing />;
  const id = courseId as keyof typeof courses;
  const stops = courseStops(id, areas.includes(state?.area) ? state.area : undefined);
  if (!stops.length) return <Missing />;
  const first = stops[0];
  // 테마별 추천 장소는 이동 경로나 소요 시간이 정해져 있지 않다.
  if (!isWalkingCourse(id)) return <ThemeCourse id={id} stops={stops} />;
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
        {tr("발견 지도에서 보기")}
      </Link>
      {!locked(first) && !first.visitOnHold && (
        <a className="v-btn" href={walkingDirections(first)} target="_blank" rel="noopener noreferrer"
          title={fill("{}까지 걸어서 가는 길", tr(first.name))}>
          {tr("네이버지도 길찾기")}
        </a>
      )}
    </div>
  );
  // 4046:130017의 순번과 장소 목록을 모든 권역에서 공유한다.
  return (
    <article lang={lang} className="tv-course walking-course">
      <Header title={tr(course.name)} backLabel={copy.back} back={paths.discover} />
      <WalkingMap stops={stops.filter(p => !locked(p))} mapState={mapState} />
      <h2>{fill("{}곳을 걸어서 돌아봐요", stops.length)}</h2>
      {schedule && <p className="walking-duration">{tr(schedule.duration)} · {tr(schedule.walk)}</p>}
      <ol>
        {stops.map((place, index) => (
          <li key={place.id}>
            <Link className="seoul-row" {...stopLink(place)}>
              <span className="seoul-row-art">{locked(place) ? <Thumb place={place} locked /> : <CardPhoto place={place} />}</span>
              <div>
                <strong>{tr(locked(place) ? place.hint : place.name)}</strong>
                <p>{tr(locked(place) ? place.category : caption(place))}</p>
                {schedule && (
                  <p className="walking-time">
                    <time>{schedule.times[place.id]}</time>
                    {schedule.walkAfter[place.id] && <> · {fill("도보 {}분", schedule.walkAfter[place.id])}</>}
                  </p>
                )}
              </div>
              <span className="walking-number">{index + 1}</span>
            </Link>
          </li>
        ))}
      </ol>
      {schedule && <p className="walking-finish">{tr(schedule.finish)}</p>}
      {near && (
        <Link className="tv-near" {...stopLink(near)}>
          {tr("코스 근처 숨은 명소")} · {tr(locked(near) ? near.hint : near.name)}
          <LineIcon name="chevron-right" size={16} />
        </Link>
      )}
      {actions}
    </article>
  );
}
