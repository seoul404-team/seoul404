import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { areas, CardPhoto, places, previewIntent, Thumb, title, unlock, useTravel, type Place } from "../../places";
import { caption } from "../data/courses";
import { useSaving } from "../hooks/useSaving";
import { useSheetSteps, type SheetStep } from "../hooks/useSheetSteps";
import { DistrictBadge, SaveButton, SheetPicks } from "./SheetPicks";
import type { PopoHandoff } from "../model/popoHandoff";
import { WalkingPopo } from "./WalkingPopo";

type Props = {
  step: SheetStep;
  stops: readonly [number, number, number];
  changeSheet: (step: SheetStep) => void;
  filter: string;
  area?: string;
  results: Place[];
  course?: { name: string; stops: Place[]; close: () => void };
  choose: (place: Place) => void;
  // 포포가 지도의 내 위치에 나가 있다.
  away?: boolean;
  popoRises?: boolean;
  handoff: RefObject<PopoHandoff>;
};

export function RecommendationSheet({ step, stops, changeSheet, filter, area, results, course, choose, away, popoRises, handoff }: Props) {
  const { tr, fill, unlockText } = useDiscoveryCopy();
  const { isOpen, countOpen } = useTravel();
  const { save, saving, view } = useSaving();
  const all = filter === "전체";
  const picks = all && !course;
  const items = course?.stops ?? (area ? results.filter(p => p.area === area) : results);
  const heading = course ? tr(course.name) : all ? tr("이런 곳 어때요?") : tr(filter) + " " + items.length;
  const sheet = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const dragging = useSheetSteps({ sheet, list, step, stops, change: changeSheet });
  const expanded = step > 0;
  const full = step === 2;
  const [showContent, setShowContent] = useState(expanded);
  const contentKey = (course ? course.name : area) + "/" + filter;

  // 닫는 동안에도 목록이 시트와 함께 내려가도록 유지한다. 모션 감소 시에는 바로 정리한다.
  useLayoutEffect(() => {
    const panel = sheet.current!;
    if (dragging) return;
    panel.style.removeProperty("--sm-drag-y");
    if (expanded) {
      setShowContent(true);
      return;
    }
    const transition = panel.getAnimations?.()[0];
    if (!transition) {
      setShowContent(false);
      return;
    }
    let active = true;
    const finish = () => { if (active) setShowContent(false); };
    transition.finished.then(finish, finish);
    return () => { active = false; };
  }, [step, expanded, dragging]);

  // 제목은 목록과 함께 밀려 올라간다. 끝까지 올렸을 때만 스크롤할 수 있어, 시트를 내리면 제목도 되돌린다.
  function followScroll() {
    const top = Math.min(80, list.current?.scrollTop ?? 0);
    sheet.current!.style.setProperty("--sm-scroll", top + "px");
    sheet.current!.toggleAttribute("data-scrolled", top > 4);
  }
  useLayoutEffect(() => {
    if (!full && list.current) list.current.scrollTop = 0;
    followScroll();
  }, [full, contentKey]);

  return (
    <article className="sm-sheet" data-tour="sheet" aria-label={tr("추천 장소")} ref={sheet}
      data-full={full || undefined} data-dragging={dragging || undefined}>
      {!away && !saving && <WalkingPopo still={expanded || dragging} rises={popoRises} handoff={handoff} />}
      <button type="button" className="sm-handle" aria-label={heading} aria-expanded={expanded}
        onClick={() => changeSheet(full ? 0 : step === 1 ? 2 : 1)}>
        <span>{picks && <DistrictBadge area={area} />}<span>{heading}</span></span>
      </button>
      {course ? <button type="button" className="sm-area-count" onClick={course.close}>{tr("코스 닫기")}</button> :
        all && (area ? <Link className="sm-area-count" to={href.district(area)} state={{ filter }}>
          {fill("{} 코스 보기", tr(title(area)))}<LineIcon name="chevron-right" size={16} />
        </Link> : <Link className="sm-area-count" to={paths.placeList} state={{ filter }}
          aria-label={`${fill("{} 전체 보기", tr("서울"))} · ${tr("열린 곳")} ${countOpen(items)}/${items.length}`}>
          {fill("{} 전체 보기", tr("서울"))}<LineIcon name="chevron-right" size={16} />
        </Link>)}
      {(expanded || showContent || dragging) && (
        <div key={contentKey} ref={list} className="sm-content" inert={!expanded} data-restore-scroll="recommendations"
          onScroll={() => {
            // 키보드로 아래 항목에 초점을 옮기면 가려지지 않게 끝까지 올린다.
            if (step === 1 && list.current!.scrollTop > 0) changeSheet(2);
            else followScroll();
          }}>
          {picks ? <SheetPicks area={area} choose={choose} save={save} /> : <>
            {items.map(p => {
              const locked = !isOpen(p);
              const content = <>
                {locked ? <Thumb place={p} locked /> : <CardPhoto place={p} />}
                <span>
                  <strong>{tr(locked ? p.hint : p.name)}</strong>
                  <small>{locked ? unlockText(unlock(p), p.game, p.minStars) : tr(caption(p))}</small>
                </span>
              </>;
              return <div className="sm-recommendation" key={p.id}>
                <button type="button" onClick={() => choose(p)} {...previewIntent(p, locked)}>{content}</button>
                {!locked && <SaveButton place={p} className="sm-save" save={save} />}
              </div>;
            })}
            {!items.length && <p className="sm-empty">{tr("이 조건에 맞는 곳이 없어요")}</p>}
            {!course && <>
              <HorizontalScroll className="sm-districts">
                {areas.map(area => {
                  const count = places.filter(p => p.area === area && (filter === "숨은 명소" ? p.game : p.tags.includes(filter))).length;
                  return count > 0 && <Link key={area} to={href.districtPlaces(area)} state={{ filter }}>{tr(title(area))} {tr(filter)} {count}{tr("곳 보기")}</Link>;
                })}
              </HorizontalScroll>
              <Link to={paths.placeList} state={{ filter }} className="v-btn">{tr("목록으로 보기")}</Link>
            </>}
          </>}
        </div>
      )}
      {view}
    </article>
  );
}
