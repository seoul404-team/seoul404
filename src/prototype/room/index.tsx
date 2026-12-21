import { paths } from "../../shared/navigation/paths";
import type { RouteObject } from "react-router";
import { Base, Customize, Recovery, TripDates } from "./base";
import { Collection, Search } from "./collection";
import { Ending, Recap, Share } from "./ending";
import "./room.scss";

export const RoomRoutes: RouteObject[] = [
  { path: paths.base, Component: Base },
  { path: paths.customize, Component: Customize },
  { path: paths.recovery, Component: Recovery },
  { path: paths.tripDates, Component: TripDates },
  { path: paths.collection, Component: Collection },
  { path: paths.search, Component: Search },
  { path: paths.ending, Component: Ending },
  { path: paths.recap, Component: Recap },
  { path: paths.share, Component: Share },
];
