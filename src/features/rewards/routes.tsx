import { screen } from "../../shared/navigation/screen";
import { ChapterClear } from "./pages/ChapterClear";
import { Comic } from "./pages/Comic";
import { Rewards } from "./pages/Rewards";

export const rewardsRoutes = [
  screen("cards", <Rewards />),
  screen("chapterClear", <ChapterClear />),
  screen("comic", <Comic />),
];
