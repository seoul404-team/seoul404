import { deferred, screen } from "../../shared/navigation/screen";
import { Explore } from "./pages/Explore";

export const exploreRoutes = [
  // 기지에서 게임하기를 누를 때 탐사 맵 코드와 첫 대사를 추가로 받지 않는다.
  screen("exploration", <Explore />),
  deferred("gameList", async () => {
    const { GameList } = await import("./pages/GameList");
    return <GameList />;
  }),
];
