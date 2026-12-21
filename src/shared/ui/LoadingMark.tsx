// V8 3455:45702의 로고와 3455:46403의 포포가 같은 5.4초 타임라인을 사용합니다.
export function LoadingMark() {
  return (
    <picture className="v-loading-mark">
      <source media="(prefers-reduced-motion: reduce)" srcSet="/v8/profile/wordmark.svg" />
      <img src="/v8/profile/splash.svg" alt="SEOUL404" width={430} height={932} fetchPriority="high" />
    </picture>
  );
}
