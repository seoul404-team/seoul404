import { screen } from "../../shared/navigation/screen";
import { PlaceList } from "./pages/PlaceList";
import { PlacePage } from "./pages/PlacePage";

export const placesRoutes = [
  screen("placeList", <PlaceList />),
  screen("place", <PlacePage />),
  screen("placeDetail", <PlacePage detail />),
  screen("saved", <PlaceList savedOnly />),
];
