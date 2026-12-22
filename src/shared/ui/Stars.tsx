export function Stars({ count }: { count: number }) {
  return (
    <span className="ga-stars" role="img" aria-label={"별 " + count + "개"}>
      {[1, 2, 3].map((i) => (
        <img
          key={i}
          alt=""
          src={i <= count ? "/v8/confirmed/star-small.webp" : "/v8/confirmed/star-empty-small.webp"}
        />
      ))}
    </span>
  );
}
