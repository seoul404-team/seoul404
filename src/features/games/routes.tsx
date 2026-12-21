import { screen } from "../../shared/navigation/screen";
import { Play } from "./pages/Play";
import { Result } from "./pages/Result";

export const gamesRoutes = [
  screen("tutorial", <Play tutorial />),
  screen("play", <Play />),
  screen("result", <Result />),
];
