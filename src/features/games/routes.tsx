import { paths } from "../../shared/navigation/paths";
import { deferred, ScreenLoadError } from "../../shared/navigation/screen";

// 두 경로에서 같은 컴포넌트를 써야 주소를 교체해도 실행 중인 프레임이 유지된다.
async function loadGame() {
  const startedAt = performance.now();
  try {
    const { GameRoute } = await import("./pages/Play");
    return { Component: GameRoute };
  } catch (error) {
    throw new ScreenLoadError(error, startedAt);
  }
}

export const gamesRoutes = [
  { id: "tutorial", path: paths.tutorial, lazy: loadGame },
  { id: "play", path: paths.play, lazy: loadGame },
  deferred("result", () => import("./pages/Result").then(({ Result }) => <Result />)),
];
