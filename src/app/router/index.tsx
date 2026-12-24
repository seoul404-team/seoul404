import { createBrowserRouter, type RouteObject } from "react-router";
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
  return createBrowserRouter(createSeoulRoutes());
}
