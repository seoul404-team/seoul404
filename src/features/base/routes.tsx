import { screen } from "../../shared/navigation/screen";
import { Base } from "./pages/Base";
import { Customize } from "./pages/Customize";
import { Recovery } from "./pages/Recovery";
import { TripDates } from "./pages/TripDates";

export const baseRoutes = [
  screen("base", <Base />),
  screen("customize", <Customize />),
  screen("recovery", <Recovery />),
  screen("tripDates", <TripDates />),
];
