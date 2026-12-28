import { useState } from "react";
import { createBrowserRouter, Navigate, useLocation, useMatches, type RouteObject } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { useGameStore } from "../../features/progress";
import { Missing } from "../../shared/ui/Missing";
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

export function createSeoulRoutes(Layout = Shell): RouteObject[] {
  return [
    {
      id: "app",
      path: "/",
      Component: Layout,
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
    const welcomeReturn = mode === "navigate" ? undefined
      : onboarding || location.state?.welcomeTour ? location.state?.welcomeReturn
      : target ? location.pathname + location.hash : undefined;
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
  const navigation = window.performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  const mode = navigation?.type === "reload"
    ? navigation.serverTiming?.some(metric => metric.name === "seoul404-hard-reload") ? "hard" : "reload"
    : navigation?.type === "back_forward" ? "back_forward" : "navigate";
  return createBrowserRouter(createSeoulRoutes(() => <BrowserEntry mode={mode} />));
}
