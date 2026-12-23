// V8 3455:45702의 로고와 3455:46403의 포포가 같은 5.4초 타임라인을 사용합니다.
// 두 원화 모두 앱과 함께 전달해 최초 재생 중 네트워크에 의존하지 않는다.
const art = import.meta.glob<string>("/public/v8/profile/{splash,wordmark}.svg", {
  eager: true, query: "?inline", import: "default",
});

export function LoadingMark() {
  return (
    <picture className="v-loading-mark">
      <source media="(prefers-reduced-motion: reduce)" srcSet={art["/public/v8/profile/wordmark.svg"]} />
      <img src={art["/public/v8/profile/splash.svg"]} draggable={false} alt="SEOUL404" width={430} height={932} fetchPriority="high" />
    </picture>
  );
}
