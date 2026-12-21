import { screen } from "../../shared/navigation/screen";
import { Ending } from "./pages/Ending";
import { Recap } from "./pages/Recap";
import { Share } from "./pages/Share";

export const endingRoutes = [
  screen("ending", <Ending />),
  screen("recap", <Recap />),
  screen("share", <Share />),
];
