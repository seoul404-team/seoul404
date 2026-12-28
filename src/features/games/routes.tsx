import { deferred } from "../../shared/navigation/screen";

export const gamesRoutes = [
  deferred("tutorial", () => import("./pages/Play").then(({ Play }) => <Play tutorial />)),
  deferred("play", () => import("./pages/Play").then(({ Play }) => <Play />)),
  deferred("result", () => import("./pages/Result").then(({ Result }) => <Result />)),
];
