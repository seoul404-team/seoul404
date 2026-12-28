import { useEffect, useState } from "react";

const art = import.meta.glob<string>("/public/v8/profile/splash.svg", { eager: true, query: "?raw", import: "default" });
// 앱을 열 때 나오는 모션로고에서 로고 둘레만 잘라 한 번만 재생하고, 포포가 숨은 마지막 모습으로 멈춘다.
const once = art["/public/v8/profile/splash.svg"]
  .replace('width="430" height="932" viewBox="0 0 430 932"', 'width="340" height="156" viewBox="45 372 340 156"')
  .replaceAll("animation-iteration-count: infinite", "animation-iteration-count: 1; animation-fill-mode: forwards");

export function ClosingLogo() {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    // 화면이 까매진 뒤에 시작한다(ending.scss의 rm-scene-out과 같은 시간).
    // 브라우저는 주소가 같은 그림의 재생 시점을 공유하므로, 다시 볼 때도 처음부터 재생되게 주소를 바꾼다.
    const timer = window.setTimeout(() => setSrc("data:image/svg+xml," + encodeURIComponent(once) + "#" + Date.now()), 1600);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <picture>
      {src && <source media="(prefers-reduced-motion: reduce)" srcSet="/v8/profile/wordmark.svg" />}
      {src && <img src={src} alt="SEOUL404" width={340} height={156} />}
    </picture>
  );
}
