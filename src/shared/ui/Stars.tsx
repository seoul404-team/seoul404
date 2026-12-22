export function Stars({ count, large = false }: { count: number; large?: boolean }) {
  return (
    <span className={"ga-stars" + (large ? " big" : "")} role="img" aria-label={"별 " + count + "개"}>
      {[1, 2, 3].map((i) => (
        <img
          key={i}
          alt=""
          src={
            "/v8/confirmed/" +
            (large ? (i <= count ? "star-gold" : "star-empty") : i <= count ? "star-small" : "star-empty-small") +
            ".webp"
          }
        />
      ))}
    </span>
  );
}
