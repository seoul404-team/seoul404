import { replace, type LoaderFunctionArgs } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { required, type Screen } from "../../shared/navigation/screen";
import type { ExplorationApi } from "./api/exploration";
import {
  MapPage,
  GameListPage,
  ClearPage,
  ComicPage,
} from "./pages/ExplorationPages";
export function exploreRoutes(api: ExplorationApi): Screen[] {
  const list = ({ request }: LoaderFunctionArgs) =>
    api.chapters(request.signal);
  async function completed(a: LoaderFunctionArgs) {
    const all = await list(a);
    const chapter = required(all.find((c) => c.id === a.params.chapterId));
    if (!chapter.cleared) return replace(paths.exploration);
    return { chapter, next: all[all.indexOf(chapter) + 1]?.id };
  }
  return [
    { id: "exploration", Component: MapPage, loader: list },
    { id: "gameList", Component: GameListPage, loader: list },
    { id: "chapterClear", Component: ClearPage, loader: completed },
    { id: "comic", Component: ComicPage, loader: completed },
  ];
}
