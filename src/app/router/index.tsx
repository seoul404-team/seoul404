import { createBrowserRouter, matchPath, type RouteObject } from "react-router";
import { isFocusedMap, paths } from "../../shared/navigation/paths";
import { Missing } from "../../shared/ui/Missing";
import { Shell } from "../layouts/Shell";
import { onboardingRoutes } from "../../features/onboarding/routes";
import { discoverRoutes } from "../../features/discover/routes";
import { placesRoutes } from "../../features/places/routes";
import { baseRoutes } from "../../features/base/routes";
import { exploreRoutes } from "../../features/explore/routes";
import { gamesRoutes } from "../../features/games/routes";
import { rewardsRoutes } from "../../features/rewards/routes";
import { collectionRoutes } from "../../features/collection/routes";
import { myRoutes } from "../../features/my/routes";
import { endingRoutes } from "../../features/ending/routes";

export function createSeoulRoutes(): RouteObject[] {
  return [
    {
      id: "app",
      path: "/",
      Component: Shell,
      ErrorBoundary: Missing,
      children: [
        ...onboardingRoutes,
        ...discoverRoutes,
        ...placesRoutes,
        ...baseRoutes,
        ...exploreRoutes,
        ...gamesRoutes,
        ...rewardsRoutes,
        ...collectionRoutes,
        ...myRoutes,
        ...endingRoutes,
        { id: "notFound", path: "*", Component: Missing },
      ],
    },
  ];
}

export function createSeoulRouter() {
  const router = createBrowserRouter(createSeoulRoutes());
  // 문서를 열 때만 적용한다. 앱 안의 이동 및 뒤로 가기에서는 안내를 재시작하지 않는다.
  const navigation = window.performance.getEntriesByType?.("navigation")[0] as
    PerformanceNavigationTiming | undefined;
  const { pathname } = router.state.location;
  const startPage = pathname === "/" || pathname === paths.onboarding;
  // 공유한 동네 목록과 지도는 새로고침해도 URL의 선택을 유지한다.
  const linked = isFocusedMap(pathname) || matchPath(paths.districtPlaces, pathname);
  if ((!linked && navigation?.type === "reload") || (startPage && navigation?.type !== "back_forward")) {
    void router.navigate(paths.onboarding, { replace: true, state: { restartOnboarding: true } });
  }
  return router;
}
