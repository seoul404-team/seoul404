import { Link, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { Missing } from "../../../shared/ui/Missing";
import { byId, districtPhotos, photoIntent, previewIntent, Row, title, useTravel } from "../../places";
import { courses, namsanCoursePins } from "../data/courses";
import "./course.scss";

export function Course() {
  const { courseId } = useParams();
  const { locked } = useTravel();
  const course = courses[courseId as keyof typeof courses];
  if (!course?.ids) return <Missing />;
  const stops = course.ids.map((id) => byId(id)).filter((p) => p != null);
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
  const actions = (
    <div className="tv-actions">
      {districtLink}
      {!locked(first) && !first.visitOnHold && (
        <a className="v-btn" href={first.mapUrl} target="_blank" rel="noopener noreferrer">
          출발지 지도 검색
        </a>
      )}
    </div>
  );
  // V8 3455:48139 · 망원동은 남산의 시간표와 달리 산책 순서를 목록에 표시한다.
  if (courseId === "mangwon") {
    return (
      <article className="tv-course walking-course">
        <Header title={course.name} back={paths.discover} />
        <Link
          className="walking-map"
          aria-label={areaName + " 지도"}
          to={paths.discover}
          state={{ area: first.area }}
        />
        <h2>{stops.length}곳을 걸어서 돌아봐요</h2>
        <ol>
          {stops.map((place, index) => (
            <li key={place.id}>
              <Link className="seoul-row seoul-row--list" to={href.place(place.id)} {...previewIntent(place, locked(place))}>
                <span className="seoul-row-art" data-place={locked(place) ? undefined : place.id} />
                <div>
                  <strong>{locked(place) ? place.hint : place.name}</strong>
                  <p>{locked(place) ? place.category : place.info}</p>
                </div>
                <span className="walking-number">{index + 1}</span>
              </Link>
            </li>
          ))}
        </ol>
        {near && (
          <Link className="tv-near" to={href.place(near.id)} {...previewIntent(near, locked(near))}>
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
            to={href.place(p.id)}
            {...previewIntent(p, locked(p))}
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
          <Row place={p} locked={locked(p)} course />
        </div>
      ))}
      <p>회현역 4번 출구까지 걸어서 8분</p>
      {near && (
        <Link className="tv-near" to={href.place(near.id)} {...previewIntent(near, locked(near))}>
          코스 근처 숨은 명소 · {locked(near) ? near.hint : near.name} ›
        </Link>
      )}
      {actions}
    </article>
  );
}
