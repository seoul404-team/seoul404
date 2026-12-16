import { replace, type LoaderFunctionArgs } from "react-router";
import { href, paths } from "../../shared/navigation/paths";
import { required, type Screen } from "../../shared/navigation/screen";
import type { GamesApi } from "./api/games";
import {
  TutorialPage,
  PlayPage,
  ResultPage,
  CardsPage,
} from "./pages/GamePages";
export function gameRoutes(api: GamesApi): Screen[] {
  async function open({ params, request }: LoaderFunctionArgs) {
    const game = required(await api.game(params.gameId!, request.signal));
    if (!game.open) throw replace(paths.exploration);
    return game;
  }
  const run = async ({ params, request }: LoaderFunctionArgs) =>
    required(await api.run(params.runId!, request.signal));
  return [
    { id: "tutorial", Component: TutorialPage, loader: open },
    {
      id: "play",
      Component: PlayPage,
      loader: open,
      action: async (a) => {
        const game = await open(a);
        const form = await a.request.formData();
        const runId = form.get("runId"),
          outcome = form.get("outcome");
        if (
          typeof runId !== "string" ||
          !runId ||
          !["win", "lose"].includes(String(outcome))
        )
          throw new Response("Invalid run", { status: 400 });
        const saved = await api.submit(
          { gameId: game.id, runId, success: outcome === "win" },
          a.request.signal,
        );
        return replace(href.result(saved.id));
      },
    },
    { id: "result", Component: ResultPage, loader: run },
    {
      id: "cards",
      Component: CardsPage,
      loader: async (a) => {
        const saved = await run(a);
        return saved.firstClear ? saved : replace(href.result(saved.id));
      },
    },
  ];
}
