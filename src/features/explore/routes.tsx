import { screen } from "../../shared/navigation/screen";
import { Explore } from "./pages/Explore";
import { GameList } from "./pages/GameList";

export const exploreRoutes = [
  screen("exploration", <Explore />),
  screen("gameList", <GameList />),
];
