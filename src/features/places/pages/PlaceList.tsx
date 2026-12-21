import { Link, useLocation } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { filters, places } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { filterPlaces } from "../model/place";
import { Row } from "../ui/PlaceRow";
import { SeoulRow } from "../ui/SeoulRow";

const seoulOrder = ["market", "hotteok", "tower", "forest", "gwangjang", "riverside", "night"];
const seoulRank = (id: string) => {
  const rank = seoulOrder.indexOf(id);
  return rank < 0 ? seoulOrder.length : rank;
};

export function PlaceList({ savedOnly = false }: { savedOnly?: boolean }) {
  const { state } = useLocation();
  const { locked, saved, countDiscovered } = useTravel();
  const area = savedOnly ? "all" : (state?.area ?? "namsan");
  const filter = savedOnly ? "저장한 곳" : (state?.filter ?? "전체");
  const all = places.filter((p) => area === "all" || p.area === area);
  const list = filterPlaces(all, filter, saved);
  const seoul = area === "all" && !savedOnly;
  const options = seoul ? filters.filter((f) => f !== "카페/바") : filters;
  if (seoul) list.sort((a, b) => seoulRank(a.id) - seoulRank(b.id));
  return (
    <article className={seoul ? "tv-list seoul-list" : "tv-list"}>
      <div className="tv-list-head">
        <Header
          title={savedOnly ? "저장한 곳" : "장소 목록"}
          back={savedOnly ? paths.my : paths.discover}
          right={savedOnly ? list.length + "곳" : "열린 곳 " + countDiscovered(all) + " / " + all.length}
        />
        {!savedOnly && (
          <nav className="tv-filters" aria-label="장소 필터">
            {options.map((f) => (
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
      {list.map((p) =>
        seoul ? (
          <SeoulRow key={p.id} place={p} filter={filter} variant="list" />
        ) : (
          <Row key={p.id} place={p} locked={locked(p)} filter={filter} />
        ),
      )}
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
