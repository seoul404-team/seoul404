import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { myCopy } from "../../my";
import { useGameStore } from "../../progress";
import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { EmptyPopo } from "../../../shared/ui/EmptyPopo";
import { Header } from "../../../shared/ui/Header";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { areas, filters, places } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { filterPlaces, title } from "../model/place";
import { PlaceGrid } from "../ui/PlaceTile";
import styles from "./PlaceList.module.scss";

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
  const { saved, countOpen } = useTravel();
  const { districtId } = useParams();
  const area = districtId ?? "all";
  const filter = savedOnly ? "저장한 곳" : filters.includes(state?.filter) ? state.filter : "전체";
  const listKey = `${area}:${filter}`;
  if (districtId && !areas.includes(districtId)) return <Missing />;
  const all = places.filter((p) => area === "all" || p.area === area);
  const list = filterPlaces(all, filter, saved);
  const emptySaved = !list.length && filter === "저장한 곳";
  const seoul = area === "all" && !savedOnly;
  const heading = area === "all" ? "" : title(area);
  const mapState = { filter, ...(districtId && { mapArea: districtId, area: districtId }) };
  if (seoul) list.sort((a, b) => seoulRank(a.id) - seoulRank(b.id));
  return (
    <article lang={t.lang} className={"tv-list " + styles.page}>
      <div className={styles.head}>
        <Header
          backLabel={t.back}
          title={savedOnly ? t.saved : heading ? fill("{} 장소 목록", tr(heading)) : tr("장소 목록")}
          back={savedOnly ? paths.my : districtId ? href.district(districtId) : paths.discover}
          right={savedOnly ? t.count(list.length) : tr("열린 곳") + " " + countOpen(all) + " / " + all.length}
        />
        {!savedOnly && (
          <HorizontalScroll as="nav" className="tv-filters" data-restore-scroll="filters" aria-label={tr("장소 필터")}>
            {filters.map((f) => (
              <Link
                to={districtId ? href.districtPlaces(districtId) : paths.placeList}
                replace
                state={{ filter: f }}
                key={f}
                aria-current={filter === f}
              >
                {tr(f)}
              </Link>
            ))}
          </HorizontalScroll>
        )}
      </div>
      <div className={styles.content} data-restore-scroll="places" key={listKey}>
        {list.length > 0 && <PlaceGrid places={list} filter={filter} showArea={area === "all"} />}
        {emptySaved ? (
          <EmptyPopo kind="saved" color={profile.color} title={savedOnly ? t.emptySaved : tr("아직 저장한 곳이 없어요")}
            hint={tr("마음에 드는 장소에서 저장을 눌러 보세요.")} />
        ) : !list.length && (
          <div className="tv-empty">
            <p>{tr("이 조건에 맞는 곳이 없어요")}</p>
          </div>
        )}
      </div>
      {!emptySaved && <footer className={styles.map}>
        <Link to={paths.discover} state={mapState}>
          <LineIcon name="map-pin" size={16} />{savedOnly ? t.map : tr("지도에서 보기")}
        </Link>
      </footer>}
    </article>
  );
}
