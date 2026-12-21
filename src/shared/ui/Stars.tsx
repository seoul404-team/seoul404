export function Stars({ count, large = false }: { count: number; large?: boolean }) {
  return (
    <span className={"ga-stars" + (large ? " big" : "")} role="img" aria-label={"별 " + count + "개"}>
      {[1, 2, 3].map((i) => (
        <img
          key={i}
          alt=""
          src={
            "/v8/" +
            (large ? (i <= count ? "star-big" : "star-blank") : i <= count ? "star" : "star-edge") +
            ".svg"
          }
        />
      ))}
    </span>
  );
}
