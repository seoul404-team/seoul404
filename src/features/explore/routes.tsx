import { deferred } from "../../shared/navigation/screen";

export const exploreRoutes = [
  deferred("exploration", async () => {
    const { Explore } = await import("./pages/Explore");
    return <Explore />;
  }),
  deferred("gameList", async () => {
    const { GameList } = await import("./pages/GameList");
    return <GameList />;
  }),
];
