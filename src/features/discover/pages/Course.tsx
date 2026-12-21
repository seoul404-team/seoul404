import { Link, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { Missing } from "../../../shared/ui/Missing";
import { byId, MapActions, Row, useTravel } from "../../places";
import { coursePins, courses } from "../data/courses";
import "./course.scss";

export function Course() {
  const { courseId } = useParams();
  const { locked } = useTravel();
  const course = courses[courseId as keyof typeof courses];
  if (!course?.ids) return <Missing />;
  const stops = course.ids.map((id) => byId(id)!);
  const near = byId(course.near);
  const timed = courseId === "namsan";
  // V8 3455:48139 · 망원동은 남산의 시간표와 달리 산책 순서를 목록에 표시한다.
  if (courseId === "mangwon") {
    return (
      <article className="tv-course walking-course">
        <Header title={course.name} back={paths.discover} />
        <Link
          className="walking-map"
          aria-label={course.name + " 지도"}
          to={paths.discover}
          state={{ area: "mangwon" }}
        />
        <h2>{stops.length}곳을 걸어서 돌아봐요</h2>
        <ol>
          {stops.map((place, index) => (
            <li key={place.id}>
              <Link className="seoul-row seoul-row--list" to={href.place(place.id)}>
                <span className="seoul-row-art" data-place={place.id} />
                <div>
                  <strong>{locked(place) ? place.hint : place.name}</strong>
                  <p>{place.info}</p>
                </div>
                <span className="walking-number">{index + 1}</span>
              </Link>
            </li>
          ))}
        </ol>
        {near && (
          <Link className="tv-near" to={href.place(near.id)}>
            코스 근처 숨은 명소: {locked(near) ? near.hint : near.name}　›
          </Link>
        )}
        <MapActions place={stops[0]} />
      </article>
    );
  }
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
