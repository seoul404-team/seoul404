import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { href, paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { areas, byId, filterPlaces, filters, photoIntent, places, title, useTravel, type Place } from "../../places";
import { useGameStore } from "../../progress";
import { featured } from "../data/seoul";
import { fetchMapPoints, type MapPoints } from "../data/mapPoints";
import type { Fix } from "../model/streetMap";
import { useMapView } from "../hooks/useMapView";
import { RecommendationSheet } from "./RecommendationSheet";
import { MapCard } from "./MapCard";
import { anchors } from "../data/anchors";
import { DiscoveryPin } from "./DiscoveryPins";
import { FollowMap, meters } from "./FollowMap";
import { LocationPrompt } from "./LocationPrompt";
import { SavedSheet } from "./SavedSheet";
import { walkingPopo } from "./mapArt";

const chips = ["전체", "저장한 곳", ...filters.filter(f => f !== "전체" && f !== "저장한 곳")];

// 지도만 확대되고 핀은 크기가 고정되므로 화면상 거리로 말풍선과 이름의 겹침을 판단한다.
function labelAbove(place: Place, selected: Place | undefined, zoom: number) {
  const focus = selected && anchors[selected.id];
  if (!focus || selected?.game || place.game) return false;
  const [x, y] = anchors[place.id];
  const gap = (focus[1] - y) * zoom;
  // 선택 핀은 중심 위 8~67px, 일반 이름은 중심 아래 13~29px에 그려진다.
  return gap > 8 + 13 && gap < 67 + 29 + 2 && Math.abs(focus[0] - x) * zoom < 24 + place.name.length * 6;
}

export function SeoulMap({ filter }: { filter: string }) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { saved, isOpen, groupFor, countOpen } = useTravel();
  const { state: progress } = useGameStore();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [asking, setAsking] = useState(false);
  const [fix, setFix] = useState<Fix>();
  const [following, setFollowing] = useState(false);
  const stop = useCallback(() => setFollowing(false), []);
  const [points, setPoints] = useState<MapPoints>();
  const map = useMapView({ left: 100 / 4.3, right: 468 / 4.3 });
  const expanded = !!state?.expanded;
  const selected = byId(state?.focus);
  const active = selected && isOpen(selected) ? selected : undefined;
  const reveal = !!(active?.game && state?.reveal);
  const savedOnly = filter === "저장한 곳";
  const savedPlaces = [...progress.saved].reverse().flatMap(id => {
    const p = byId(id);
    return p && isOpen(p) && (!state?.group || groupFor(p.id).id === state.group) ? [p] : [];
  });
  const illustrated = places.filter(p => Object.hasOwn(anchors,p.id));
  const pins = savedOnly ? savedPlaces.filter(p => Object.hasOwn(anchors,p.id)) :
    illustrated.filter(p => !p.game || filter === "전체" || filter === "숨은 명소" || p.tags.includes(filter));
  const results = !fix && filter === "먹거리"
    ? illustrated.filter(p => !p.game && p.tags.includes(filter))
    : filterPlaces(fix ? places : illustrated, filter, saved);
  const distance = active && fix && points?.get(active.id);
  const nearby = fix && points && Array.from(points, ([id,point]) => ({ place:byId(id), d:meters(fix,point) }))
    .filter(r => r.place && isOpen(r.place) && r.d < 1500).sort((a,b) => a.d-b.d)[0]?.place?.area;
  const term = query.trim().toLowerCase();
  const matches = term ? places.filter(p => (isOpen(p) ? p.name : p.hint).toLowerCase().includes(term) || title(p.area).includes(term)) : [];
  function change(patch: object, push = false) {
    navigate(paths.discover, { replace: !push, state: { ...state, ...patch } });
  }
  function resetSearch() { setQuery(""); setSearching(false); }
  function choose(p: Place) {
    resetSearch();
    if (!isOpen(p)) return navigate(href.district(p.area), { state: { lockedPin: p.id } });
    change({ focus:p.id, area:p.area, detail:false, reveal:false }, !active);
  }
  function close() {
    change({ focus:undefined, detail:false, reveal:false });
  }
  function selectFilter(next: string) {
    resetSearch();
    map.reset();
    if (next === "저장한 곳") { setFix(undefined); stop(); }
    change({ filter:next === filter ? "전체" : next, group:undefined, focus:undefined, expanded:false, reveal:false, detail:false });
  }
  useEffect(() => {
    if (!fix || points) return;
    const request = new AbortController();
    void fetchMapPoints(request.signal).then(data => {
      if (!request.signal.aborted) setPoints(data);
    }).catch(() => { /* 좌표가 없어도 GPS와 지도 타일은 그대로 사용한다. */ });
    return () => request.abort();
  }, [!!fix, points]);
  useEffect(() => {
    if (nearby && nearby !== state?.area) change({ area: nearby });
  }, [nearby]);

  return (
    <section className="sm-map" data-food={filter === "먹거리"} aria-label="서울 발견 지도" style={map.style} data-expanded={expanded} data-saved={savedOnly}
      data-selected={!!active} data-detail={!!active && state?.detail} data-reveal={reveal}
      onKeyDown={e => { if (e.key === "Escape") searching ? resetSearch() : active ? close() : selectFilter("전체"); }}>
      {fix ? <FollowMap start={fix} points={points} filter={filter} selected={active}
        follow={following} stop={stop} choose={choose} onFix={setFix} /> :
        <div className="sm-window" role="group" aria-label="지도 영역" tabIndex={0} {...map.controls}
          data-zoomed={map.view.zoom > 1} inert={searching || !!state?.detail}
          onClick={e => {
            if (map.panned.current || e.target !== e.currentTarget) return;
            if (active) close();
            else if (expanded || savedOnly) selectFilter("전체");
          }}>
          <div className="sm-layer">
            {pins.map(p => {
              const [x,y] = anchors[p.id];
              const top = 466 + (y-466)*map.view.zoom + map.view.y*9.32;
              if (p !== active && top + 30 > (active ? 596 : savedOnly ? 428 : expanded ? 344 : 764)) return null;
              return <DiscoveryPin key={p.id} place={p} filter={filter} top={y} left={x} selected={p === active}
                labelAbove={!reveal && labelAbove(p, active, map.view.zoom)}
                inactive={reveal && p !== active} reveal={p === active && reveal} choose={() => reveal ? change({detail:true,reveal:false}) : choose(p)} />;
            })}
          </div>
        </div>}
      <label className="sm-search" data-tour="search" inert={reveal || !!state?.detail}>
        <LineIcon name="search" />
        <input type="search" aria-label="장소 검색" placeholder="가고 싶은 곳을 검색해 보라냥" value={query}
          onFocus={() => setSearching(true)} onChange={e => { setSearching(true); setQuery(e.target.value); }} />
        {searching && <button aria-label="검색 닫기" onClick={resetSearch}>×</button>}
      </label>
      <HorizontalScroll as="nav" className="sm-filters" data-restore-scroll="filters" aria-label="장소 필터">
        {chips.map(f => <button key={f} aria-pressed={filter === f} disabled={reveal || !!state?.detail} onClick={e => {
          selectFilter(f);
          e.currentTarget.scrollIntoView?.({block:"nearest",inline:"nearest"});
        }}>{f}</button>)}
      </HorizontalScroll>
      {!reveal && !state?.detail && <button className="sm-locate" aria-label="내 위치" aria-pressed={following}
        aria-haspopup="dialog" onClick={() => {
          if (fix && following) { stop(); setFix(undefined); return; }
          if (fix) setFix(undefined);
          setAsking(true);
        }}><LineIcon name="locate-fixed" /></button>}
      {active ? <>
        {!reveal && !state?.detail && !following && <img className="sm-popo" src={walkingPopo} alt="" />}
        <MapCard key={active.id} place={active} detail={!!state?.detail} reveal={reveal}
          close={close} expand={() => change({detail:true, reveal:false})}
          distance={fix && distance ? (meters(fix,distance)/1000).toFixed(1)+"km" : undefined} />
      </> : savedOnly ?
        <SavedSheet list={savedPlaces} group={state?.group} select={group => change({group})} close={() => selectFilter("전체")} choose={choose} /> :
        <RecommendationSheet expanded={expanded} changeSheet={open => change({expanded:open})}
          filter={filter} items={filter === "전체" ? featured() : results} following={following} />}
      {searching && <div className="sm-results" role="region" aria-label="검색 결과">
        {!term && <><Link to={paths.streetMap}>실제 지도</Link>
          <Link to={paths.placeList} aria-label="목록으로 보기" state={{filter}}>목록으로 보기 <small>열린 곳 {countOpen(places)} / {places.length}</small></Link></>}
        {areas.filter(area => title(area).includes(term)).map(area =>
          <Link to={href.district(area)} state={{filter}} key={area} aria-label={title(area)+" 동네 보기"}>{title(area)} 동네 보기</Link>)}
        {matches.map(p => <button key={p.id} onClick={() => choose(p)} {...photoIntent(isOpen(p) ? p.id : undefined)}>
          {isOpen(p) ? p.name : p.hint}<small>{title(p.area)} · {isOpen(p) ? p.category : "잠김"}</small>
        </button>)}
        {term && !matches.length && <p className="sm-empty">일치하는 장소가 없어요</p>}
      </div>}
      {asking && <LocationPrompt follow close={() => setAsking(false)} locate={position => {
        setAsking(false); setFix(position); setFollowing(true); selectFilter("전체");
      }} />}
    </section>
  );
}
