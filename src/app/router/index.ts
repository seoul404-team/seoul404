import { createBrowserRouter, replace, type RouteObject } from "react-router";
import {
  AppLayout,
  TabsLayout,
  Splash,
  RouteError,
  NotFound,
} from "../layouts";
import { paths, tabs, type Page } from "../../shared/navigation/paths";
import { onboardingRoutes } from "../../features/onboarding/routes";
import { discoverRoutes } from "../../features/discover/routes";
import { placeRoutes } from "../../features/places/routes";
import { baseRoutes } from "../../features/base/routes";
import { exploreRoutes } from "../../features/explore/routes";
import { gameRoutes } from "../../features/games/routes";
import { collectionRoutes } from "../../features/collection/routes";
import { myRoutes } from "../../features/my/routes";
import { endingRoutes } from "../../features/ending/routes";
import type { Services } from "../services";
import { guarded } from "./guard";

export function createSeoulRoutes(api: Services): RouteObject[] {
  const screens = [
    ...onboardingRoutes(api.session),
    ...discoverRoutes(api.discover),
    ...placeRoutes(api.places),
    ...baseRoutes,
    ...exploreRoutes(api.explore),
    ...gameRoutes(api.games),
    ...collectionRoutes(api.collection),
    ...myRoutes,
    ...endingRoutes(api.ending),
  ];
  const mainTabs = new Set<Page>(tabs.map((t) => t.page));
  const group = (hasTabs: boolean) =>
    screens
      .filter((s) => mainTabs.has(s.id) === hasTabs)
      .map((s) => guarded(s, api.session));
  return [
    {
      id: "app",
      Component: AppLayout,
      HydrateFallback: Splash,
      ErrorBoundary: RouteError,
      children: [
        {
          id: "entry",
          index: true,
          Component: Splash,
          loader: async ({ request }) =>
            replace(
              (await api.session.landing(request.signal)) ?? paths.onboarding,
            ),
        },
        { id: "tabs", Component: TabsLayout, children: group(true) },
        ...group(false),
        { id: "notFound", path: "*", Component: NotFound },
      ],
    },
  ];
}
export function createSeoulRouter(api: Services) {
  return createBrowserRouter(createSeoulRoutes(api));
}
