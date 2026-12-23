import { preparePhoto } from "./data/preparePhoto";
import { screen } from "../../shared/navigation/screen";
import { PlaceList } from "./pages/PlaceList";
import { PlacePage } from "./pages/PlacePage";

export const placesRoutes = [
  screen("placeList", <PlaceList />),
  screen("districtPlaces", <PlaceList />),
  { ...screen("place", <PlacePage />), loader: typeof window !== "undefined" && window.placeGallery ? preparePhoto : undefined },
  { ...screen("placeDetail", <PlacePage detail />), loader: typeof window !== "undefined" && window.placeGallery ? preparePhoto : undefined },
  screen("saved", <PlaceList savedOnly />),
];
