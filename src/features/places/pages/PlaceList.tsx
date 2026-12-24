import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { myCopy } from "../../my";
import { useGameStore } from "../../progress";
import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { Header } from "../../../shared/ui/Header";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { areas, filters, places } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { namsanGroups } from "../data/neighborhoods";
import { filterPlaces, title } from "../model/place";
import { Row } from "../ui/PlaceRow";
import { SeoulRow } from "../ui/SeoulRow";

const seoulOrder = ["market", "mangwon-09", "tower", "forest", "riverside", "night"];
const seoulRank = (id: string) => {
  const rank = seoulOrder.indexOf(id);
  return rank < 0 ? seoulOrder.length : rank;
};

export function PlaceList({ savedOnly = false }: { savedOnly?: boolean }) {
  const { state } = useLocation();
  const { state: profile } = useGameStore();
  const t = myCopy(profile.language);
  const { tr, fill } = useDiscoveryCopy();
  const { locked, saved, countOpen } = useTravel();
  const { districtId } = useParams();
  const area = districtId ?? "all";
  const group = area === "namsan" ? namsanGroups.find((g) => g.id === state?.group) : undefined;
  const filter = savedOnly ? "저장한 곳" : filters.includes(state?.filter) ? state.filter : "전체";
  const listKey = `${area}:${group?.id ?? ""}:${filter}`;
  if (districtId && !areas.includes(districtId)) return <Missing />;
  const all = places.filter((p) =>
    (area === "all" || p.area === area) && (!group || group.ids.includes(p.id)),
  );
  const list = filterPlaces(all, filter, saved);
  const seoul = area === "all" && !savedOnly;
  const heading = group?.name ?? (area === "all" ? "" : title(area));
  const mapState = { filter, group: group?.id };
  const mapUrl = districtId ? href.districtMap(districtId) : paths.discover;
  if (seoul) list.sort((a, b) => seoulRank(a.id) - seoulRank(b.id));
  return (
    <article lang={t.lang} className={seoul ? "tv-list seoul-list" : "tv-list"}>
      <div className="tv-list-head">
        <Header
          backLabel={t.back}
          title={savedOnly ? t.saved : heading ? fill("{} 장소 목록", tr(heading)) : tr("장소 목록")}
          back={savedOnly ? paths.my : mapUrl}
          right={savedOnly ? t.count(list.length) : tr("열린 곳") + " " + countOpen(all) + " / " + all.length}
        />
        {!savedOnly && (
          <HorizontalScroll as="nav" className="tv-filters" data-restore-scroll="filters" aria-label={tr("장소 필터")}>
            {filters.map((f) => (
              <Link
                to={districtId ? href.districtPlaces(districtId) : paths.placeList}
                replace
                state={{ filter: f, group: group?.id }}
                key={f}
                aria-current={filter === f}
              >
                {tr(f)}
              </Link>
            ))}
          </HorizontalScroll>
        )}
      </div>
      <div className="tv-list-content" data-restore-scroll="places" key={listKey}>
        {list.map((p) =>
          seoul ? (
            <SeoulRow key={p.id} place={p} filter={filter} variant="list" />
          ) : (
            <Row
              key={p.id}
              badge={savedOnly ? (locked(p) ? t.locked : p.game ? t.hidden : t.popular) : undefined}
              place={p} locked={locked(p)} filter={filter} group={group?.id}
            />
          ),
        )}
        {!list.length && (
          <div className="tv-empty">
            <p>{savedOnly ? t.emptySaved : tr(filter === "저장한 곳" ? "아직 저장한 곳이 없어요" : "이 조건에 맞는 곳이 없어요")}</p>
          </div>
        )}
      </div>
      <footer className="tv-list-actions">
        <Link className="v-btn" to={mapUrl} state={mapState}>
          {savedOnly ? t.map : tr("지도에서 보기")}
        </Link>
      </footer>
    </article>
  );
}
