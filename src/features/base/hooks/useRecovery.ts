import { baseCopy } from "../data/copy";
import { href, paths } from "../../../shared/navigation/paths";
import { chapters, games } from "../../games";
import { useGameStore } from "../../progress";

export function useRecovery() {
  const { state, next, completed, cleared, pendingChapter } = useGameStore();
  const copy = baseCopy(state.language);
  const { t, label } = copy;
  const game = games.find((g) => g.code === next)!;
  const left = games.filter((g) => g.chapter === game.chapter && !cleared(g.code)).length;
  const percent = Math.round((completed / games.length) * 100);
  const finished = completed === games.length;
  const status = { copy, game, percent, finished, pendingChapter, completed };
  if (finished) {
    return {
      ...status,
      name: t("record"),
      hint: t("restored"),
      action: t("ending"),
      resume: { to: paths.ending },
    };
  }
  if (pendingChapter) {
    return {
      ...status,
      name: t("areaDone", label(chapters[pendingChapter - 1])),
      hint: t("unlock"),
      action: t("story"),
      resume: { to: href.comic(String(pendingChapter)) },
    };
  }
  return {
    ...status,
    name: game.code + " " + label(game.name),
    hint: t(game.chapter ? "remaining" : "left", left),
    action: undefined,
    resume: { to: paths.exploration, state: { code: next } },
  };
}
