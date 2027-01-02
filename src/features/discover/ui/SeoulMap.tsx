import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router";
import { districtTheme } from "../../../shared/assets/districts";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { closeOnEscape } from "../../../shared/ui/Dialog";
import { href, paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { areas, AreaSheet, byId, filterPlaces, filters, photoIntent, places, PlaceVisual, title, usePlaceSheet, useTravel, type Place } from "../../places";
import { useGameStore } from "../../progress";
import { areaAtCenter, districtView, seoulOverview, useDiscoveryPoints } from "../data/discoveryPoints";
import { courseStops, isWalkingCourse, walkingCourses } from "../data/courses";
import { towerView } from "../data/publicPoints";
import { allowedLocation, allowLocation } from "../model/location";
import { allowCompass, hasCompass } from "../model/heading";
import type { PopoHandoff } from "../model/popoHandoff";
import { discoveryLayout, mapFooter } from "../model/discoveryLayout";
import { searchSuggestions } from "../model/searchSuggestions";
import { courseMapStops, courseMapView } from "../model/courseMap";
import { project, viewport, visibleMapPosition, type Fix, type MapSize, type View } from "../model/streetMap";
import { inSeoul } from "../model/districtGeometry";
import { useDiscoveryGPS } from "../hooks/useDiscoveryGPS";
import { useMapHistory } from "../hooks/useMapHistory";
import { useStreetMap } from "../hooks/useStreetMap";
import { usePopoReturn } from "../hooks/usePopoReturn";
import { useUnlockScene } from "../hooks/useUnlockScene";
import { leaveSounds, skipUnlockSounds, unlockSounds } from "../data/unlockSounds";
import { useSounds } from "../../../shared/audio/useSounds";
import { RecommendationSheet } from "./RecommendationSheet";
import { MapCard } from "./MapCard";
import { MapPlaceList } from "./MapPlaceList";
import { DiscoveryMap, meters } from "./DiscoveryMap";
import { locateColor } from "./LocationPopo";
import { LocationPrompt } from "./LocationPrompt";
import { OutsideSeoul } from "./OutsideSeoul";
import { allGroups, SavedSheet } from "./SavedSheet";
import { UnlockScene } from "./UnlockScene";
import { EmptyPopo } from "../../../shared/ui/EmptyPopo";
import { WalkingPopo } from "./WalkingPopo";
import { AreaMenu } from "./AreaMenu";
import { categoryIcons, chipColors, mapIcon } from "./mapArt";

const chips = ["저장한 곳", "숨은 명소", ...filters.filter(f => f !== "전체" && f !== "저장한 곳" && f !== "숨은 명소")];
// 검색창을 누르면 먼저 보여 주는 추천 키워드. 장소의 종류와 이름에서 찾는다.
const keywords = ["시장", "베이커리", "디저트", "공원", "서점"];
const clearPanel = { returns: undefined, group: undefined, savedAreas: undefined, savedFolded: undefined, focus: undefined, pinGroup: undefined, expanded: false, full: false, reveal: false, pinSelection: false, course: undefined };

export function SeoulMap({ filter }: { filter: string }) {
  const { tr, lang } = useDiscoveryCopy();
  const { key, state } = useLocation();
  const navigate = useNavigate();
  const navigation = useNavigationType();
  const { saved, isOpen, groups, groupsFor } = useTravel();
  const { state: progress } = useGameStore();
  const { restored, remember } = useMapHistory();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [choosingArea, setChoosingArea] = useState(false);
  const [areaMenu, setAreaMenu] = useState<{ left: number; top: number }>();
  const [submitted, setSubmitted] = useState(false);
  const [asking, setAsking] = useState(false);
  // 시트와 내 위치를 오갈 때 포포가 떠난 자리
  const handoff = useRef<PopoHandoff>({ walked: 0 });
  const [outside, setOutside] = useState(false);
  // 내 위치를 한 번 더 누르면 on이 되어 기기가 향한 쪽을 비춘다. 방향을 읽지 못하면 lost로 남아 다음에는 끈다.
  const [compass, setCompass] = useState<"on" | "lost">();
  const points = useDiscoveryPoints();
  const requestedCourse: unknown = state?.course;
  const courseId = filter === "전체" && isWalkingCourse(requestedCourse) ? requestedCourse : undefined;
  const mappedStops = courseId ? courseMapStops(courseStops(courseId), points) : undefined;
  const coursePins = mappedStops?.length ? mappedStops : undefined;
  const [browsing, setBrowsing] = useState(restored?.browsing ?? false);
  const gps = useDiscoveryGPS();
  const { fix, following, issue } = gps;
  const expanded = !!state?.expanded;
  const step = expanded ? state?.full ? 2 : 1 : 0;
  const selected = byId(state?.focus);
  const active = selected;
  const point = active && points.get(active.id);
  const reveal = !!(active?.game && isOpen(active) && state?.reveal);
  const scene = useUnlockScene(reveal);
  const unlock = scene.step;
  const unlocking = reveal && unlock !== "done";
  const savedOnly = filter === "저장한 곳";
  // 저장한 곳은 목록을 연 채 시작하고, 내리면 다른 카테고리처럼 필터와 핀은 두고 시트만 접는다.
  const savedOpen = savedOnly && !state?.savedFolded;
  // 지운 그룹이 이동 기록에 남아 있으면 그룹 목록을 보여 준다.
  const savedGroup = state?.group === allGroups || groups.some(g => g.id === state?.group) ? state.group as string : undefined;
  const savedPlaces = [...progress.saved].reverse().flatMap(id => {
    const p = byId(id);
    return p && isOpen(p) && (!savedGroup || savedGroup === allGroups || groupsFor(p.id).some(g => g.id === savedGroup)) ? [p] : [];
  });
  // 새로고침 시 지도 메모리는 비워져도 수동 이동으로 기록한 권역은 이력에 남는다.
  const initialDistrict = !active && !fix && !issue
    ? (areas.includes(state?.area) ? state.area : "namsan")
    : undefined;
  const mapArea = state?.mapArea ?? initialDistrict;
  const district = !browsing && areas.includes(mapArea) ? mapArea : undefined;
  // 저장한 곳에서는 여러 동네를 함께 고를 수 있고, 지도를 움직여도 고른 동네를 유지한다.
  const savedAreas: string[] = !savedOnly ? [] : Array.isArray(state?.savedAreas) ? areas.filter(a => state.savedAreas.includes(a)) :
    district && state?.mapArea ? [district] : [];
  const matching = savedOnly ? savedPlaces : filterPlaces(places, filter, saved);
  const inArea = (p: Place) => savedOnly ? !savedAreas.length || savedAreas.includes(p.area) : !district || p.area === district;
  const results = matching.filter(inArea);
  // 카테고리를 고르면 목록은 그 장소만 보여 주고, 지도에는 나머지도 원래 모습으로 남긴다.
  const eligible = new Set((Object.hasOwn(categoryIcons, filter) ? places.filter(inArea) : results)
    .filter(p => isOpen(p) || (p.game && points.has(p.id)))
    .map(p => p.id));
  if (active) eligible.add(active.id);
  // 핀은 지도를 이동할 때마다 다시 묶이므로 탭한 순간의 순서를 이력에 보관한다.
  const ids: string[] = Array.isArray(state?.pinGroup) ? state.pinGroup : [];
  const nearby = active && !reveal && ids[0] === active.id ? ids.flatMap(id => {
    const place = byId(id);
    return place && eligible.has(id) ? [place] : [];
  }) : [];
  const grouped = nearby.length > 1;
  const lockOpen = !!active && !grouped && !isOpen(active);
  const term = query.trim().toLowerCase();
  const matchesText = (value: string) => [value, tr(value)].some(text => text.toLowerCase().includes(term));
  const seoul = !!term && matchesText("서울");
  const districts = seoul ? areas : areas.filter(area => matchesText(title(area)));
  // 추천 키워드는 어느 언어에서 골라도 한국어 종류로 찾는다. 잠긴 명소는 안내 문구로 찾되, 키워드에서는 뺀다(시장 ≠ 전시장).
  const keyword = keywords.find(word => tr(word).toLowerCase() === term);
  const kind = keyword ?? term;
  const matches = term ? places.filter(p => (isOpen(p) ? matchesText(p.name) || p.name.includes(kind) || !!p.location?.toLowerCase().includes(kind) : !keyword && matchesText(p.hint))
    || matchesText(title(p.area))) : [];
  // 잠긴 명소의 이름은 추천 검색어로 알려 주지 않는다.
  const suggestions = searching && term && !submitted ? searchSuggestions(query,
    ["서울", ...areas.map(title), ...keywords, ...places.filter(isOpen).map(p => p.name)].map(word => tr(word))) : [];
  function distance(place: Place) {
    const target = points.get(place.id);
    return fix && target ? (meters(fix, target) / 1000).toFixed(1) + "km" : undefined;
  }
  // 동네를 열 때 숨은 명소까지 담았는지 기억해, 탭만 바꾼 뒤 화면 크기가 달라져도 배율을 유지한다.
  const framedSecrets = useRef(filter === "숨은 명소");
  function overview(size: MapSize) {
    const layout = discoveryLayout(size);
    return state?.mapArea === "seoul" ? seoulOverview(points, size) :
      (coursePins && courseMapView(coursePins, size, 198 + layout.headerOffset, layout.collapsed - 66)) ??
      (district ? districtView(district, points, framedSecrets.current, size) : towerView);
  }
  const [defaultView] = useState(() => overview(viewport));
  const manualMove = useRef(false);
  const preserveFocusView = useRef(!!restored);
  const map = useStreetMap(restored?.view ?? (point ? project(point, coursePins ? defaultView.zoom : 17) : defaultView), () => {
    manualMove.current = true;
    preserveFocusView.current = true;
    if (following) gps.stop();
    if (issue) gps.reset();
    setBrowsing(true);
  });
  const { focusOn, setView, size } = map;
  const layout = useMemo(() => discoveryLayout(size), [size]);
  const cardKey = grouped ? nearby.map(p => p.id).join(",") : active?.id;
  const card = usePlaceSheet(cardKey);
  const stepped = (active?.game || grouped) && !reveal ? card : undefined;
  // 장소 선택 중에는 하단 탭이 없으므로 접힌 제목 높이만 남긴다.
  const cardTop = card.step === 0 ? layout.collapsed + mapFooter : card.step === 1 ? layout.open : layout.full;
  // 빈 목록은 포포와 안내 문구가 하단 탭 위에 보이도록 한다.
  const savedTop = results.length ? layout.saved : Math.min(layout.saved, Math.max(0, size.height - 292));
  const sheet = reveal ? layout.reveal : stepped ? cardTop : lockOpen ? layout.locked : active ? layout.summary :
    savedOpen ? savedTop : expanded ? layout.open : layout.collapsed;
  const layoutStyle = {
    "--map-footer": `${mapFooter}px`,
    "--map-header-offset": `${layout.headerOffset}px`,
    "--sheet-top": `${sheet}px`,
    "--sm-full-top": `${layout.full}px`,
    "--sm-open-top": `${layout.open}px`,
    "--sm-collapsed-top": `${layout.collapsed}px`,
  } as CSSProperties;
  const area = district ?? areaAtCenter(map.view, points);
  const listArea = !savedOnly ? area : savedAreas.length === 1 ? savedAreas[0] : undefined;
  // 직접 고른 동네만 칩에 표시한다. 고르기 전이나 지도를 옮긴 뒤에는 회색이다.
  const picked = state?.mapArea && district;
  const previousView = useRef(restored?.overview ?? defaultView);
  const previousFocus = useRef(restored ? active?.id : undefined);

  const measured = useRef(viewport);
  const fitOverview = useEffectEvent(() => {
    const first = measured.current === viewport;
    // 카드를 닫고 남은 위치처럼 동네 전체 구도가 아니면 화면 크기가 바뀌어도 그대로 둔다.
    const before = overview(measured.current), base = previousView.current;
    const moved = base.x !== before.x || base.y !== before.y || base.zoom !== before.zoom;
    measured.current = size;
    if ((first && restored) || moved || browsing || fix || (!district && !coursePins && mapArea !== "seoul")) return;
    const next = overview(size);
    previousView.current = next;
    if (!active) setView(next);
  });
  useLayoutEffect(() => {
    if (size !== measured.current) fitOverview();
  }, [size]);

  useLayoutEffect(() => {
    remember({ view: map.view, overview: previousView.current, browsing });
  }, [remember, map.view, browsing]);

  function change(patch: object, push = false) {
    return navigate(paths.discover, { replace: !push, state: { ...state, ...patch } });
  }
  async function openDetail(p: Place) {
    // 돌아왔을 때 개방 효과가 다시 재생되지 않게 요약으로 바꿔 둔다.
    if (reveal) await change({ reveal: false });
    await navigate(href.placeDetail(p.id), {
      state: { fromMapKey: key, filter: state?.filter, group: state?.group, savedAreas: state?.savedAreas, mapArea: state?.mapArea,
        course: active?.id === p.id ? courseId : undefined },
    });
  }
  function resetSearch() { setQuery(""); setSearching(false); setSubmitted(false); }
  function submitSearch(text: string) {
    setQuery(text);
    setSubmitted(!!text.trim());
    // 결과를 가리지 않도록 화면 키보드를 내린다.
    if (text.trim() && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  useEffect(() => {
    if (!searching) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Element && !event.target.closest(".sm-search, .sm-results")) {
        resetSearch();
      }
    }
    document.addEventListener("pointerdown", dismissOutside, true);
    return () => document.removeEventListener("pointerdown", dismissOutside, true);
  }, [searching]);

  function dismissPanel() {
    if (active || expanded || savedOpen) {
      change({ ...clearPanel, filter, ...(savedOnly && { group: state?.group, savedAreas: state?.savedAreas, savedFolded: true }) });
    }
  }
  function startSearch() {
    if (searching) return;
    dismissPanel();
    setSearching(true);
  }
  function showDistrict(area: string, keep?: object) {
    resetSearch();
    if (issue) gps.reset();
    else gps.stop();
    setBrowsing(false);
    framedSecrets.current = !!keep && filter === "숨은 명소";
    const next = area === "seoul" ? seoulOverview(points, size) : districtView(area, points, framedSecrets.current, size);
    previousView.current = next;
    focusOn(next);
    change({ ...clearPanel, mapArea: area, area: area === "seoul" ? undefined : area, filter: "전체", ...keep });
  }
  // 동네를 바꿔도 고른 카테고리와 저장 그룹은 유지한다.
  function selectAreas(next: string[]) {
    showDistrict(next.length === 1 ? next[0] : "seoul", { filter, ...(savedOnly && { group: state?.group, savedAreas: next, savedFolded: state?.savedFolded }) });
  }
  function choose(p: Place, fromPin = false, pinGroup?: string[]) {
    resetSearch();
    if (!fromPin && !isOpen(p)) return navigate(href.district(p.area), { state: { lockedPin: p.id } });
    if (issue) gps.reset();
    else gps.stop();
    if (!active) previousView.current = map.view;
    const destination = points.get(p.id);
    // 서울 전체를 보던 중에 고르면 그 장소가 보이도록 확대한다.
    const near = !fromPin && state?.mapArea === "seoul";
    if (fromPin && (p.game || pinGroup) && destination) map.panTo(destination);
    else if (!fromPin || destination) focusOn(destination ? (view) => project(destination, near ? Math.max(view.zoom, 17) : view.zoom) :
      districtView(p.area, points, false, size));
    change({ focus:p.id, pinGroup, area:p.area, returns:undefined, reveal:false, pinSelection:fromPin,
      course: coursePins?.some(stop => stop.place.id === p.id) ? courseId : undefined }, !active);
  }
  // 검색으로 찾은 열린 장소는 요약을 거치지 않고 상세를 바로 연다. 뒤로 가면 검색하기 전 지도가 나온다.
  function openResult(p: Place) {
    if (!isOpen(p)) return choose(p);
    resetSearch();
    return navigate(href.placeDetail(p.id));
  }
  function close(stay = false) {
    if (state?.returns && !stay) return navigate(-1);
    // 카드를 닫으면 고르기 전으로 돌아가지 않고, 보던 위치와 배율의 지도만 남긴다.
    previousView.current = map.view;
    if (expanded && active) return navigate(-1);
    change({ returns:undefined, focus:undefined, pinGroup:undefined, pinSelection:false, reveal:false,
      area:reveal ? active!.area : district ?? areaAtCenter(previousView.current, points) });
  }

  function locate(position: Fix, follow: boolean) {
    setAsking(false);
    if (!inSeoul(position)) return leaveSeoul();
    allowLocation(follow ? "follow" : "once");
    setBrowsing(true);
    setCompass(undefined);
    const view = project(position, 16);
    change({ ...clearPanel, filter:"전체", area:areaAtCenter(view, points), mapArea:undefined });
    focusOn(view);
    if (follow) gps.start(position);
    else gps.once(position);
  }
  // 서울 밖에서는 기기 위치를 버리고 처음 들어왔을 때와 같은 남산 지도를 보여 준다.
  function leaveSeoul() {
    gps.reset();
    setBrowsing(false);
    previousView.current = districtView("namsan", points, false, size);
    focusOn(previousView.current);
    change({ ...clearPanel, area:"namsan", mapArea:undefined, filter:"전체" });
    setOutside(true);
  }
  function selectFilter(next: string) {
    resetSearch();
    const filterName = next === filter ? "전체" : next;
    // 탭을 바꿔도 보던 위치와 배율을 유지한다.
    if (active) focusOn(previousView.current);
    change({ ...clearPanel, filter:filterName });
  }
  // 위치만 보이면 방향으로, 방향까지 보이면 시트로 넘어간다. 나침반이 없거나 허용하지 않으면 바로 시트로 보낸다.
  function nextLocationStep() {
    if (compass || !hasCompass()) return sendHome();
    const answer = allowCompass();
    if (answer === true) setCompass("on");
    else void answer.then(allowed => allowed ? setCompass("on") : sendHome());
  }
  // 지도를 옮겨 포포가 화면 밖에 있으면 끄지 않고 내 위치로 돌아온다.
  function returnTo(position: Fix) {
    const view = project(position, 16);
    dismissPanel();
    change({ area:areaAtCenter(view, points), mapArea:undefined });
    focusOn(view);
    if (allowedLocation() === "follow") gps.start(position, true);
  }
  // 포포만 시트로 돌려보내고 보던 지도는 그대로 둔다.
  function sendHome() {
    setCompass(undefined);
    gps.reset();
  }
  // 위치를 쓸 수 없으면 허용한 것을 잊고 처음 지도로 돌아간다.
  function stopLocation() {
    allowLocation();
    gps.reset();
    previousView.current = towerView;
    focusOn(towerView);
    change({ ...clearPanel, area:"namsan", mapArea:undefined, filter:"전체" });
  }

  // 좌표가 갱신되면 선택한 핀을 따라가되, 사용자가 조작하거나 복원한 구도는 유지한다.
  useLayoutEffect(() => {
    const changed = previousFocus.current !== active?.id;
    if (changed) preserveFocusView.current = false;
    if (point && !((active?.game || grouped) && state?.pinSelection) && !preserveFocusView.current) {
      const center = (view: View) => project(point, view.zoom);
      // 개방 효과는 지도가 열릴 때부터 명소의 위치에 맞춰 재생된다.
      if (reveal) setView(center);
      else focusOn(center);
    }
    if (changed && !active && navigation === "POP") focusOn(previousView.current);
    previousFocus.current = active?.id;
  }, [active?.id, point?.lat, point?.lng, reveal, focusOn, setView, navigation]);
  const leftSeoul = useEffectEvent(leaveSeoul);
  useLayoutEffect(() => {
    if (following && fix) {
      if (inSeoul(fix)) focusOn(project(fix, 16));
      else leftSeoul();
    }
    if (issue) focusOn(towerView);
  }, [following, fix, issue, focusOn]);
  useEffect(() => {
    if (map.animating) return;
    // 장소를 고를 때는 choose가 장소와 동네를 한 번에 기록한다.
    const syncArea = manualMove.current || following;
    manualMove.current = false;
    if (issue) {
      allowLocation();
      if (state?.area !== "namsan") change({ area:"namsan" });
    } else if (syncArea && !active && area !== state?.area) {
      // 다른 권역으로 이동하면 이전 검색에서 지정한 동네가 복원되지 않도록 한다.
      change({ area, mapArea: undefined });
    }
  }, [map.view, map.animating, area, following, issue]);

  const { popo, leave } = usePopoReturn(() => close());
  useSounds(!progress.sound ? undefined : popo ? leaveSounds :
    reveal && scene.played ? scene.skipped ? skipUnlockSounds : unlockSounds : undefined);
  function dismissWithEscape() {
    if (searching) resetSearch();
    else if (active) (reveal ? leave : close)();
    else if (savedOpen) change({ savedFolded: true });
    else if (expanded) change({ expanded: false, full: false });
  }
  return (
    <section lang={lang} className="sm-map" style={layoutStyle} aria-label={tr("서울 발견 지도")} data-expanded={expanded} data-saved={savedOnly} data-searching={searching}
      data-selected={!!active} data-lock-open={lockOpen} data-reveal={reveal} data-unlock={unlocking ? unlock : undefined} data-rises={popo === "rise" || undefined}
      onKeyDown={!asking && (searching || active || savedOpen || expanded) ? closeOnEscape(dismissWithEscape) : undefined}>
      <DiscoveryMap map={map} gps={gps} looking={compass === "on"} loseHeading={() => setCompass("lost")} handoff={handoff} points={points} eligible={eligible} filter={filter} savedGroup={savedOnly ? savedGroup : undefined} selected={active} selectedGroup={grouped ? nearby : undefined}
        coursePins={coursePins} layout={layout} sheet={sheet}
        blocked={searching || lockOpen} reveal={reveal} expanded={expanded}
        choose={(p, pinGroup) => reveal ? openDetail(p) : choose(p, true, pinGroup)}
        dismiss={() => {
          // 지도를 눌렀다면 목록으로 돌아가지 않고 지도에 남는다.
          if (active) close(true);
          else if (expanded && coursePins) change({ expanded: false, full: false });
          else if (savedOpen) change({ savedFolded: true });
          else if (expanded) selectFilter("전체");
        }} />
      {searching && <div className="sm-search-veil" />}
      <form className="sm-search" role="search" data-tour="search" inert={reveal || lockOpen} onSubmit={e => {
        e.preventDefault();
        submitSearch(query);
      }}>
        <label><LineIcon name="search" />
        <input type="search" enterKeyHint="search" autoComplete="off" aria-label={tr("장소 검색")} placeholder={tr("가고 싶은 곳을 검색해 보라냥")} value={query}
          onFocus={startSearch} onClick={startSearch}
          onChange={e => { startSearch(); setQuery(e.target.value); setSubmitted(false); }} /></label>
        {searching && <button type="button" aria-label={tr("검색 닫기")} onClick={resetSearch}><LineIcon name="close" /></button>}
      </form>
      <HorizontalScroll as="nav" className="sm-filters" data-restore-scroll="filters" aria-label={tr("장소 필터")} wheel>
        <button className="sm-area-button" style={districtTheme(picked)} aria-expanded={!!areaMenu} aria-controls="area-menu" disabled={reveal || lockOpen} onClick={e => {
          resetSearch();
          const chip = e.currentTarget, strip = chip.offsetParent as HTMLElement | null;
          setAreaMenu(areaMenu ? undefined : {
            left: Math.max(12, (strip?.offsetLeft ?? 0) + chip.offsetLeft - (strip?.scrollLeft ?? 0)),
            top: (strip?.offsetTop ?? 0) + chip.offsetTop + chip.offsetHeight + 6,
          });
        }}>
          <LineIcon name="map-pin" size={16} />{tr(picked ? title(picked) : "동네")}<LineIcon name="chevron-down" size={16} />
        </button>
        {chips.map(f => <button key={f} aria-pressed={filter === f} disabled={reveal || lockOpen} onClick={e => {
          selectFilter(f);
          e.currentTarget.scrollIntoView?.({block:"nearest",inline:"nearest"});
        }}><i className="sm-chip-icon" aria-hidden="true"
          style={{ "--chip": chipColors[f], maskImage: `url("${mapIcon(f === "저장한 곳" ? "star" : categoryIcons[f] ?? "gem")}")` } as CSSProperties} />{tr(f)}</button>)}
      </HorizontalScroll>
      {!reveal && !lockOpen && (!expanded || active) && <button className="sm-locate" aria-label={tr("내 위치")} aria-pressed={!!fix} data-looking={compass === "on" || undefined} style={{ "--beam": locateColor(progress.color) } as CSSProperties}
        aria-haspopup={fix ? undefined : "dialog"} onClick={() => {
          resetSearch();
          setOutside(false);
          if (fix) return visibleMapPosition(map.view, fix, 174 + layout.headerOffset, Math.min(sheet - 24, size.height - 18), size) ? nextLocationStep() : returnTo(fix);
          dismissPanel();
          setAsking(true);
        }}><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
          {compass === "on" ? <>
            <linearGradient id="locate-beam" x1="0" y1="1" x2="0" y2="0"><stop offset=".3" stopColor="var(--beam)" /><stop offset="1" stopColor="var(--beam)" stopOpacity="0" /></linearGradient>
            <path d="M6.2 6.5a8 8 0 1 0 11.6 0M4 12h3.5M16.5 12H20M12 16.5V20" />
            <path className="beam" d="M12 12.5 5.8 2.5h12.4z" />
          </> : <><circle cx="12" cy="12" r="8" /><path d="M12 4v3.5M12 16.5V20M4 12h3.5M16.5 12H20" /></>}
        </svg></button>}
      {!reveal && !lockOpen && !expanded && !active && !savedOpen && !coursePins && !searching &&
        <Link className="sm-list-link" to={listArea ? href.districtPlaces(listArea) : paths.placeList} state={{ filter, ...(savedOnly && { areas: savedAreas }) }}>
          <img src="/v8/map-list.svg" alt="" />{tr("목록으로 보기")}
        </Link>}
      {active ? <>
        {!reveal && !fix && <div className="sm-popo"><WalkingPopo still /></div>}
        {!point && <div className="sm-no-point" role="status" data-reveal={reveal}>
          {reveal && <span className="sm-secret">
            <PlaceVisual place={active} alt="" draggable={false} />
          </span>}
          {tr("표시할 수 있는 위치 정보가 없어요")}
        </div>}
        {unlocking && <UnlockScene place={active} from={state?.from} step={unlock} change={scene.setStep} skip={scene.skip} />}
        {grouped ?
          <MapPlaceList key={cardKey} places={nearby} steps={card}
            close={() => close()} expand={openDetail} distance={distance} /> :
          (!unlocking || unlock === "card") && <MapCard key={active.id} place={active} reveal={reveal} leaving={popo === "hide"} steps={stepped}
            close={() => reveal ? leave() : close()} expand={() => openDetail(active)} distance={distance(active)} />}
      </> : savedOpen ?
        <SavedSheet list={results} areas={savedAreas} chooseAreas={() => setChoosingArea(true)} group={savedGroup} select={group => change({group})} close={() => change({ savedFolded: true })} choose={p => choose(p)} /> :
        <RecommendationSheet handoff={handoff} step={step} stops={[0, layout.open - layout.collapsed, layout.full - layout.collapsed]}
          changeSheet={next => change(savedOnly ? { savedFolded: !next } : { expanded: next > 0, full: next === 2 })}
          filter={filter} area={savedOnly ? undefined : area} results={results}
          course={courseId && coursePins ? {
            name: walkingCourses[courseId].name, stops: coursePins.map(s => s.place), close: () => showDistrict(courseId),
          } : undefined}
          choose={p => choose(p)} away={!!fix} popoRises={popo === "rise"} />}
      {searching && !term && <div className="sm-results sm-keywords" role="region" aria-label={tr("추천 키워드")}>
        {keywords.map((word, i) => <button key={word} onClick={() => submitSearch(tr(word))}>
          <b aria-hidden="true">{i + 1}</b>{tr(word)}
        </button>)}
      </div>}
      {!!suggestions.length && <div className="sm-results" role="region" aria-label={tr("추천 검색어")}>
        {suggestions.map(word => <button key={word} className="sm-suggestion" onClick={() => submitSearch(word)}>
          <LineIcon name="search" />{word}
        </button>)}
      </div>}
      {searching && term && submitted && <div className="sm-results" role="region" aria-label={tr("검색 결과")}>
        {seoul && <button onClick={() => showDistrict("seoul")}>{tr("지도로 서울 전체 보기")}</button>}
        {districts.map(area =>
          <button key={area} onClick={() => showDistrict(area)}>{tr(title(area))} {tr("동네 보기")}</button>)}
        {matches.map(p => <button key={p.id} onClick={() => openResult(p)} {...photoIntent(isOpen(p) ? p.id : undefined, { gallery: true })}>
          {tr(isOpen(p) ? p.name : p.hint)}<small>{tr(title(p.area))} · {tr(isOpen(p) ? p.category : "잠김")}</small>
        </button>)}
        {!seoul && !matches.length && !districts.length && (
          <EmptyPopo kind="places" color={progress.color} title={tr("일치하는 장소가 없어요")}
            hint={tr("다른 장소 이름이나 동네 이름으로 검색해 보세요.")} />
        )}
      </div>}
      {areaMenu && <AreaMenu at={areaMenu} selected={picked ?? (state?.mapArea === "seoul" ? "seoul" : undefined)}
        choose={area => { setAreaMenu(undefined); selectAreas(area === "seoul" ? [] : [area]); }} close={() => setAreaMenu(undefined)} />}
      {choosingArea && <AreaSheet selected={savedAreas}
        count={area => matching.filter(p => p.area === area).length} apply={selectAreas} close={() => setChoosingArea(false)} />}
      {outside && <OutsideSeoul close={() => setOutside(false)} />}
      {asking && <LocationPrompt resume={allowedLocation()} preview={map.view} onFailure={stopLocation} close={() => setAsking(false)}
        locate={position => locate(position, true)} locateOnce={position => locate(position, false)} />}
    </section>
  );
}
