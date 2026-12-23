import { preparePhoto } from "../places";
import { screen } from "../../shared/navigation/screen";
import { Course } from "./pages/Course";
import { Discover } from "./pages/Discover";
import { DistrictPage } from "./pages/DistrictPage";
import { Guide } from "./pages/Guide";
import { GuideList } from "./pages/GuideList";

export const discoverRoutes = [
  screen("discover", <Discover />),
  { ...screen("district", <DistrictPage />), loader: typeof window !== "undefined" && window.placeGallery ? preparePhoto : undefined },
  screen("course", <Course />),
  screen("guides", <GuideList />),
  screen("guide", <Guide />),
];
