import { Star } from "./Star";

export function Stars({ count, size = 18, label = "별 " + count + "개" }: { count: number; size?: 18 | 24; label?: string }) {
  return (
    <span className="ga-stars" role="img" aria-label={label}>
      {[1, 2, 3].map((i) => <Star key={i} size={size} won={i <= count} />)}
    </span>
  );
}
