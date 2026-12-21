import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate } from "react-router";
import { RouterProvider } from "react-router/dom";
import "./prototype/common.scss";
import { Shell, Missing } from "./prototype/ui";
import { Discover } from "./prototype/Discover";
import { TravelRoutes } from "./prototype/travel";
import { RoomRoutes } from "./prototype/room";
import { ProfileRoutes } from "./prototype/profile";
import { ArcadeRoutes } from "./prototype/arcade";
import { paths } from "./shared/navigation/paths";

const router = createBrowserRouter([
  {
    path: "/",
    Component: Shell,
    ErrorBoundary: Missing,
    children: [
      { index: true, element: <Navigate to={paths.discover} replace /> },
      { path: paths.discover, Component: Discover },
      ...TravelRoutes,
      ...RoomRoutes,
      ...ProfileRoutes,
      ...ArcadeRoutes,
      { path: "*", Component: Missing },
    ],
  },
]);
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
