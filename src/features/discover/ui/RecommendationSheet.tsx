import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useLayoutEffect, useRef, useState } from "react";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { areas, districtPhotos, photoIntent, places, previewIntent, Thumb, title, unlock, useTravel, type Place } from "../../places";
import { caption, courses, recommendations } from "../data/courses";
import { featured } from "../data/seoul";
import { mapIcon, walkingPopo } from "./mapArt";
import { SaveGroups, Shape } from "./SaveGroups";

type Props = {
  expanded: boolean;
  changeSheet: (open: boolean) => void;
  filter: string;
  area?: string;
  results: Place[];
  course?: { name: string; stops: Place[]; close: () => void };
  choose: (place: Place) => void;
  following?: boolean;
  showDistrict: (area: string) => void;
};

export function RecommendationSheet({ expanded, changeSheet, filter, area, results, course, choose, following, showDistrict }: Props) {
  const { tr, unlockText } = useDiscoveryCopy();
  const { saved, isOpen, groupFor, countOpen } = useTravel();
  const [saving, setSaving] = useState<string>();
  const all = filter === "전체";
  const local = area ? results.filter(p => p.area === area) : results;
  const items = course?.stops ?? (all ? featured(area, isOpen) : local);
  const heading = course ? tr(course.name) : all ? tr("이런 곳 어때요?") : tr(filter) + " " + items.length;
  const sheet = useRef<HTMLElement>(null);
  const start = useRef<{ id: number; x: number; y: number; scale: number; offset: number } | null>(null);
  const dragged = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [showContent, setShowContent] = useState(expanded);
  const swipe = useRef<{ x: number; y: number } | null>(null);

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
  }, [expanded, dragging]);

  function cancelDrag() {
    start.current = null;
    dragged.current = true;
    setDragging(false);
  }

  return (
    <article className="sm-sheet" data-tour="sheet" aria-label={tr("추천 장소")} ref={sheet} data-dragging={dragging || undefined}>
      {!following && !saving && <img className="sm-popo" src={walkingPopo} alt="" />}
      <button
        type="button"
        className="sm-handle"
        aria-label={heading}
        aria-expanded={expanded}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          const panel = sheet.current!;
          const rect = panel.getBoundingClientRect();
          const scale = rect.width / panel.offsetWidth || 1;
          const offset = (rect.top - panel.parentElement!.getBoundingClientRect().top) / scale - panel.offsetTop;
          start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, scale, offset };
          dragged.current = false;
          event.currentTarget.setPointerCapture?.(event.pointerId);
        }}
        onPointerMove={(event) => {
          const origin = start.current;
          if (!origin || origin.id !== event.pointerId) return;
          const dy = event.clientY - origin.y;
          if (!dragged.current && Math.abs(dy) <= Math.max(8, Math.abs(event.clientX - origin.x))) return;
          if (!dragged.current) {
            dragged.current = true;
            setDragging(true);
            setShowContent(true);
          }
          sheet.current!.style.setProperty("--sm-drag-y", `${origin.offset + dy / origin.scale}px`);
        }}
        onPointerCancel={(event) => {
          if (start.current?.id === event.pointerId) cancelDrag();
        }}
        onLostPointerCapture={(event) => {
          if (start.current?.id === event.pointerId) cancelDrag();
        }}
        onPointerUp={(event) => {
          if (start.current?.id !== event.pointerId) return;
          const dx = Math.abs(event.clientX - start.current.x);
          const dy = event.clientY - start.current.y;
          start.current = null;
          setDragging(false);
          dragged.current ||= Math.max(dx, Math.abs(dy)) > 8;
          if (Math.abs(dy) < 18 || dx >= Math.abs(dy)) return;
          const opening = dy < 0;
          if (expanded !== opening) changeSheet(opening);
        }}
        onClick={(event) => {
          if (event.detail === 0 || !dragged.current) changeSheet(!expanded);
          dragged.current = false;
        }}
      >
        <span>{heading}</span>
      </button>
      {course ? <button type="button" className="sm-area-count" onClick={course.close}>{tr("코스 닫기")}</button> : all && <Link className="sm-area-count" to={area ? href.district(area) : paths.placeList}
        state={{ filter }} {...photoIntent(area ? districtPhotos[area] : undefined)}>
        {tr(area ? title(area) : "서울 전체")} · {tr("열린 곳")} {countOpen(local)}/{local.length}
      </Link>}
      {(expanded || showContent) && (
        <div
          key={area + "/" + filter}
          className="sm-content"
          inert={!expanded}
          data-restore-scroll="recommendations"
          onTouchStart={(event) => {
            const finger = event.touches[0];
            swipe.current =
              event.currentTarget.scrollTop <= 0 && event.touches.length === 1
                ? { x: finger.clientX, y: finger.clientY }
                : null;
          }}
          onTouchEnd={(event) => {
            const origin = swipe.current;
            swipe.current = null;
            if (!origin || event.currentTarget.scrollTop > 0) return;
            const finger = event.changedTouches[0];
            const dy = finger.clientY - origin.y;
            if (dy > 44 && dy > Math.abs(finger.clientX - origin.x)) changeSheet(false);
          }}
        >
          {all && !course && (
            <HorizontalScroll className="sm-courses" data-restore-scroll="courses">
              {recommendations(area).map((card) => (
                <Link to={href.course(card.id)} key={card.id} state={{ area }}>
                  <strong>{tr(courses[card.id].name)}</strong>
                  <span>{tr(card.text)}</span>
                </Link>
              ))}
            </HorizontalScroll>
          )}
          {items.map(p => {
            const locked = !isOpen(p);
            const group = saved(p.id) ? groupFor(p.id) : undefined;
            const content = <>
              <Thumb place={p} locked={locked} />
              <span>
                <strong>{tr(locked ? p.hint : p.name)}</strong>
                <small>{locked ? unlockText(unlock(p), p.game, p.minStars) : tr(caption(p))}</small>
              </span>
            </>;
            return <div className="sm-recommendation" key={p.id}>
              {area || course ? <button type="button" onClick={() => choose(p)} {...previewIntent(p, locked)}>{content}</button> :
                <Link to={href.place(p.id)} state={{ filter }} {...previewIntent(p, locked)}>{content}</Link>}
              {!locked && <button type="button" className="sm-save" aria-label={tr(p.name) + " " + tr(group ? "저장 그룹 변경" : "저장")}
                aria-haspopup="dialog" onClick={() => setSaving(p.id)}>
                {group ? <Shape shape={group.shape} /> : <img src={mapIcon("save")} alt="" />}
              </button>}
            </div>;
          })}
          {!items.length && <p className="sm-empty">{tr("이 조건에 맞는 곳이 없어요")}</p>}
          <HorizontalScroll className="sm-districts">
            <Link to={paths.streetMap}>{tr("실제 지도")}</Link>
            {areas.map(area => {
              const count = places.filter(p => p.area === area && (filter === "숨은 명소" ? p.game : p.tags.includes(filter))).length;
              return filter === "전체"
                ? <button key={area} onClick={() => showDistrict(area)}>{tr(title(area))} {tr("동네 보기")}</button>
                : count > 0 && <Link key={area} to={href.districtPlaces(area)} state={{ filter }}>{tr(title(area))} {tr(filter)} {count}{tr("곳 보기")}</Link>;
            })}
          </HorizontalScroll>
          <Link to={paths.placeList} state={{ filter }} className="v-btn">
            {tr("목록으로 보기")}
          </Link>
        </div>
      )}
      {saving && <SaveGroups placeId={saving} close={() => setSaving(undefined)} done={() => setSaving(undefined)} />}
    </article>
  );
}
