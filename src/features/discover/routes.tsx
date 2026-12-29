import { screen } from "../../shared/navigation/screen";
import { Course } from "./pages/Course";
import { Discover, SharedMap } from "./pages/Discover";
import { DistrictPage } from "./pages/DistrictPage";
import { Guide } from "./pages/Guide";
import { GuideList } from "./pages/GuideList";

export const discoverRoutes = [
  screen("discover", <Discover />),
  screen("streetMap", <SharedMap />),
  screen("streetPlace", <SharedMap />),
  screen("districtMap", <SharedMap />),
  screen("placeMap", <SharedMap />),
  screen("district", <DistrictPage />),
  screen("course", <Course />),
  screen("guides", <GuideList />),
  screen("guide", <Guide />),
];
