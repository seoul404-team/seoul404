import { useLayoutEffect, useRef, useState } from "react";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { areas, SeoulRow, places, title, type Place } from "../../places";
import { courses } from "../data/courses";
import { recommendations } from "../data/seoul";
import { walkingPopo } from "./mapArt";

type Props = {
  expanded: boolean;
  changeSheet: (open: boolean) => void;
  filter: string;
  items: Place[];
  following?: boolean;
};

export function RecommendationSheet({ expanded, changeSheet, filter, items, following }: Props) {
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
    <article className="sm-sheet" data-tour="sheet" aria-label="추천 장소" ref={sheet} data-dragging={dragging || undefined}>
      {!following && <img className="sm-popo" src={walkingPopo} alt="" />}
      <button
        type="button"
        className="sm-handle"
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
        <span>{filter === "전체" ? "이런 곳 어때요?" : filter + " " + items.length}</span>
      </button>
      {(expanded || showContent) && (
        <div
          key={filter}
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
          {filter === "전체" && (
            <HorizontalScroll className="sm-courses" data-restore-scroll="courses">
              {recommendations.map((card) => (
                <Link to={href.course(card.id)} key={card.id}>
                  <strong>{courses[card.id].name}</strong>
                  <span>{card.text}</span>
                </Link>
              ))}
            </HorizontalScroll>
          )}
          <HorizontalScroll className="sm-districts">
            <Link to={paths.streetMap}>실제 지도</Link>
            {areas.map(area => {
              const count = places.filter(p => p.area === area && (filter === "숨은 명소" ? p.game : p.tags.includes(filter))).length;
              return filter === "전체"
                ? <Link key={area} to={href.district(area)}>{title(area)} 동네 보기</Link>
                : count > 0 && <Link key={area} to={href.districtPlaces(area)} state={{ filter }}>{title(area)} {filter} {count}곳 보기</Link>;
            })}
          </HorizontalScroll>
          {items.map((p) => (
            <SeoulRow key={p.id} place={p} filter={filter} />
          ))}
          {!items.length && <p className="sm-empty">
            {filter === "저장한 곳" ? "아직 저장한 곳이 없어요" : "이 조건에 맞는 곳이 없어요"}
          </p>}
          <Link to={paths.placeList} state={{ filter }} className="v-btn">
            목록으로 보기
          </Link>
        </div>
      )}
    </article>
  );
}
