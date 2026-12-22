import { useRef } from "react";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { SeoulRow, type Place } from "../../places";
import { courses } from "../data/courses";
import { recommendations } from "../data/seoul";

type Props = {
  expanded: boolean;
  changeSheet: (open: boolean) => void;
  filter: string;
  items: Place[];
};

export function RecommendationSheet({ expanded, changeSheet, filter, items }: Props) {
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  return (
    <article className="sm-sheet" aria-label="추천 장소">
      <button
        type="button"
        className="sm-handle"
        aria-expanded={expanded}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          start.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          dragged.current = false;
          event.currentTarget.setPointerCapture?.(event.pointerId);
        }}
        onPointerCancel={() => {
          start.current = null;
          dragged.current = true;
        }}
        onPointerUp={(event) => {
          if (start.current?.id !== event.pointerId) return;
          const dx = Math.abs(event.clientX - start.current.x);
          const dy = event.clientY - start.current.y;
          start.current = null;
          dragged.current = Math.max(dx, Math.abs(dy)) > 8;
          if (Math.abs(dy) < 18 || dx >= Math.abs(dy)) return;
          const opening = dy < 0;
          if (expanded !== opening) changeSheet(opening);
        }}
        onClick={(event) => {
          if (event.detail === 0 || !dragged.current) changeSheet(!expanded);
          dragged.current = false;
        }}
      >
        이런 곳 어때요?
      </button>
      {expanded && (
        <div
          key={filter}
          className="sm-content"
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
          {items.map((p) => (
            <SeoulRow key={p.id} place={p} filter={filter} />
          ))}
          {!items.length && <p className="sm-empty">
            {filter === "저장한 곳" ? "아직 저장한 곳이 없어요" : "이 조건에 맞는 곳이 없어요"}
          </p>}
          <Link to={paths.placeList} state={{ area: "all", filter }} className="v-btn">
            목록으로 보기
          </Link>
        </div>
      )}
    </article>
  );
}
