import { useState } from "react";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { myCopy } from "../../my";
import { useGameStore } from "../../progress";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { EmptyPopo } from "../../../shared/ui/EmptyPopo";
import { Header } from "../../../shared/ui/Header";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { areas, filters, places } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { byId, filterPlaces, title } from "../model/place";
import { AreaButton } from "../ui/AreaButton";
import { AreaSheet } from "../ui/AreaSheet";
import { Pagination } from "../ui/Pagination";
import { PlaceGrid } from "../ui/PlaceTile";
import styles from "./PlaceList.module.scss";

const seoulOrder = ["market", "mangwon-09", "tower", "forest", "riverside", "night"];
const seoulRank = (id: string) => {
  const rank = seoulOrder.indexOf(id);
  return rank < 0 ? seoulOrder.length : rank;
};

const pageSize = 10;
const savedFilter = "저장한 곳";
const categories = filters.filter(f => f !== savedFilter);
// 저장한 장소만 모은 화면에는 저장한 곳을 다시 넣지 않는다.
const listFilters = ["전체", savedFilter, ...categories.filter(f => f !== "전체")];

// 동네(여러 곳), 카테고리(한 가지), 페이지는 주소 대신 화면 상태에 둔다.
// 한 동네만 고르면 그 동네 목록의 주소를 쓴다.
// 발견의 추천 줄에서 오면 picks에 담긴 추천 장소만 그 순서대로 보여 준다.
export function PlaceList({ savedOnly = false }: { savedOnly?: boolean }) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { state: profile } = useGameStore();
  const t = myCopy(profile.language);
  const { tr, fill } = useDiscoveryCopy();
  const { saved, countOpen, locked } = useTravel();
  const { districtId } = useParams();
  const [choosing, setChoosing] = useState(false);
  if (districtId && !areas.includes(districtId)) return <Missing />;
  const picked = districtId ? [districtId] :
    areas.filter(area => Array.isArray(state?.areas) && state.areas.includes(area));
  const chips = savedOnly ? categories : listFilters;
  const filter = chips.includes(state?.filter) ? state.filter : "전체";
  const picks = !savedOnly && Array.isArray(state?.picks) ? (state.picks as string[]).flatMap(id => byId(id) ?? []) : undefined;
  const matching = picks ?? filterPlaces(savedOnly ? filterPlaces(places, savedFilter, saved) : places, filter, saved);
  const inAreas = (p: { area: string }) => !picked.length || picked.includes(p.area);
  const all = places.filter(inAreas);
  const list = matching.filter(inAreas);
  if (picked.length !== 1 && !savedOnly && !picks) list.sort((a, b) => seoulRank(a.id) - seoulRank(b.id));
  // 열린 곳을 먼저 보여 주는 순서는 페이지를 나누기 전에 정한다.
  const ordered = [...list.filter(p => !locked(p)), ...list.filter(locked)];
  const total = Math.max(1, Math.ceil(ordered.length / pageSize));
  const page = Number.isInteger(state?.page) ? Math.min(total, Math.max(1, state.page)) : 1;
  const savedView = savedOnly || filter === savedFilter;
  const nothingSaved = savedView && !places.some(p => saved(p.id));

  const view = { filter, areas: picked, ...(picks && { picks: state.picks, picksName: state.picksName }) };
  // 발견 지도는 필터를 한 가지만 쓰고, 저장한 곳이 아니면 동네도 한 곳이나 서울 전체만 보여 준다.
  const mapFilter = savedOnly ? savedFilter : filter;
  const mapState = { filter: picked.length > 1 && !savedView ? "전체" : mapFilter, ...(picked.length === 1 ? { mapArea: picked[0], area: picked[0] } : { mapArea: "seoul" }),
    ...(savedView && picked.length && { savedAreas: picked }) };

  function selectAreas(next: string[]) {
    void navigate(savedOnly ? paths.saved : next.length === 1 ? href.districtPlaces(next[0]) : paths.placeList,
      { replace: true, state: { filter, areas: next } });
  }
  return (
    <article lang={t.lang} className={"tv-list " + styles.page}>
      <div className={styles.head}>
        <Header
          backLabel={t.back}
          title={savedOnly ? t.saved : picks ? fill(String(state.picksName), tr(districtId ? title(districtId) : "서울")) : picked.length === 1 ? fill("{} 장소 목록", tr(title(picked[0]))) : tr("장소 목록")}
          back={savedOnly ? paths.my : districtId ? href.district(districtId) : paths.discover}
          right={savedOnly || picks ? t.count(list.length) : tr("열린 곳") + " " + countOpen(all) + " / " + all.length}
        />
        {!(savedOnly && nothingSaved) && !picks && (
          <HorizontalScroll as="nav" className="tv-filters" data-restore-scroll="filters" aria-label={tr("장소 필터")} wheel>
            <AreaButton picked={picked} open={() => setChoosing(true)} />
            {chips.map((f) => (
              <Link to="." replace state={{ ...view, filter: f }} key={f} aria-current={filter === f}>
                {tr(f)}
              </Link>
            ))}
          </HorizontalScroll>
        )}
      </div>
      <div className={styles.content} data-restore-scroll="places" key={[picked, filter, page].join(":")}>
        {list.length > 0 && <PlaceGrid places={ordered.slice((page - 1) * pageSize, page * pageSize)} filter={mapFilter} showArea={picked.length !== 1} />}
        <Pagination page={page} total={total} state={next => ({ ...view, page: next })} />
        {nothingSaved ? (
          <EmptyPopo kind="saved" color={profile.color} title={t.emptySaved}
            hint={tr("마음에 드는 장소에서 저장을 눌러 보세요.")} />
        ) : !list.length && (
          <div className="tv-empty">
            <p>{tr("이 조건에 맞는 곳이 없어요")}</p>
          </div>
        )}
      </div>
      {!nothingSaved && <footer className={styles.map}>
        <Link to={paths.discover} state={mapState}>
          <LineIcon name="map-pin" size={16} />{savedOnly ? t.map : tr("지도에서 보기")}
        </Link>
      </footer>}
      {choosing && <AreaSheet selected={picked} count={area => matching.filter(p => p.area === area).length}
        apply={selectAreas} close={() => setChoosing(false)} />}
    </article>
  );
}
