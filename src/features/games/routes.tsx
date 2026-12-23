import { deferred } from "../../shared/navigation/screen";

export const gamesRoutes = [
  deferred("tutorial", async () => {
    const { Play } = await import("./pages/Play");
    return <Play tutorial />;
  }),
  deferred("play", async () => {
    const { Play } = await import("./pages/Play");
    return <Play />;
  }),
  deferred("result", async () => {
    const { Result } = await import("./pages/Result");
    return <Result />;
  }),
];
