import { useState } from "react";
import { createBrowserRouter, matchRoutes, Navigate, useLocation, useMatches, type RouteObject } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { resetVisitPreferences, useGameStore } from "../../features/progress";
import { recoveringScreen, RouteError } from "./RouteError";
import { NotFound } from "./NotFound";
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

export function createSeoulRoutes(Layout = Shell, recovered?: string): RouteObject[] {
  return [
    {
      id: "app",
      path: "/",
      Component: Layout,
      errorElement: <RouteError recovered={recovered} />,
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
        { id: "notFound", path: "*", Component: NotFound },
      ],
    },
  ];
}

type EntryMode = "navigate" | "reload" | "hard" | "back_forward";

// 최초 문서에만 적용한다. replace 이후의 앱 내부 이동은 다시 가로채지 않는다.
function BrowserEntry({ mode }: { mode: EntryMode }) {
  const location = useLocation();
  const [firstKey] = useState(location.key);
  const route = useMatches().at(-1)?.id;
  const { state } = useGameStore();
  if (route === "notFound" || location.key !== firstKey || mode === "back_forward") return <Shell />;

  const onboarding = route === "onboarding";
  const beforeStart = !state.gift && !state.onboarded && state.welcomeStep !== "gift";
  const target = location.pathname !== "/" && !onboarding;
  if (mode === "hard" || (onboarding && (mode === "navigate" || beforeStart))) {
    // 일반 새로고침만 첫 방문 링크를 이어간다. 강력 새로고침은 이전 안내의 복귀 주소도 버린다.
    const welcomeReturn = mode === "reload" ? location.state?.welcomeReturn : undefined;
    return <Navigate to={paths.onboarding} replace state={{
      startAtSplash: true, repeatWelcome: state.onboarded || state.gift, welcomeReturn,
    }} />;
  }
  if (mode === "navigate" && target && !state.onboarded && !location.state?.welcomeTour) {
    return <Navigate to={paths.onboarding} replace state={{ welcomeReturn: location.pathname + location.hash }} />;
  }
  return <Shell />;
}

export function createSeoulRouter() {
  const recovered = recoveringScreen();
  const navigation = window.performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  const mode = recovered ? "reload" : navigation?.type === "reload"
    ? navigation.serverTiming?.some(metric => metric.name === "seoul404-hard-reload") ? "hard" : "reload"
    : navigation?.type === "back_forward" ? "back_forward" : "navigate";
  const recoveredKey = recovered ? window.history.state?.key ?? "default" : undefined;
  const routes = createSeoulRoutes(() => <BrowserEntry mode={mode} />, recoveredKey);
  // 첫 화면에서 이전 선택이 잠깐 보이지 않도록 라우터를 열기 전에 한 번만 초기화한다.
  if (!recovered && mode !== "back_forward") {
    const route = matchRoutes(routes, window.location.pathname)?.at(-1)?.route.id;
    if (route !== "notFound" && (mode !== "navigate" || route === "onboarding")) {
      resetVisitPreferences();
    }
  }
  return createBrowserRouter(routes);
}
