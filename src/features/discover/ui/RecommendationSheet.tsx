import { useRef } from "react";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { SeoulRow, type Place } from "../../places";
import { recommendations } from "../data/seoul";

type Props = {
  expanded: boolean;
  changeSheet: (open: boolean) => void;
  filter: string;
  items: Place[];
};

export function RecommendationSheet({ expanded, changeSheet, filter, items }: Props) {
  const start = useRef<number | null>(null);
  const dragged = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  return (
    <article className="sm-sheet" aria-label="추천 장소">
      <button
        type="button"
        className="sm-handle"
        aria-expanded={expanded}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          start.current = event.clientY;
          dragged.current = false;
          event.currentTarget.setPointerCapture?.(event.pointerId);
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={(event) => {
          if (start.current === null) return;
          const distance = event.clientY - start.current;
          start.current = null;
          if (Math.abs(distance) < 18) return;
          dragged.current = true;
          const opening = distance < 0;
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
            <div className="sm-courses">
              {recommendations.map((card) => (
                <Link to={href.course(card.id)} key={card.id}>
                  <strong>{card.name}</strong>
                  <span>{card.text}</span>
                </Link>
              ))}
            </div>
          )}
          {items.map((p) => (
            <SeoulRow key={p.id} place={p} filter={filter} />
          ))}
          {!items.length && <p className="sm-empty">아직 저장한 곳이 없어요</p>}
          <Link to={paths.placeList} state={{ area: "all", filter }} className="v-btn">
            목록으로 보기
          </Link>
        </div>
      )}
    </article>
  );
}
