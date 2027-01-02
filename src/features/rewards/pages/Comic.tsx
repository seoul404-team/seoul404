import { useMemo } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { gameByCode, games } from "../../games";
import { finishComic, seeStory } from "../../progress";
import { ComicStrip } from "../../story";
import { useRewardProgress } from "../hooks/useRewardProgress";
import { parseChapterId } from "../model/chapterId";

export function Comic() {
  const c = parseChapterId(useParams().chapterId);
  const redirectState = useMemo(() => ({ chapter: c }), [c]);
  const navigate = useNavigate();
  const { state: from } = useLocation();
  const { store: { state, stamps, openAll }, played } = useRewardProgress();
  if (c === undefined) return <Missing />;
  if (!stamps.includes(c)) return <Navigate replace to={paths.gameList} state={redirectState} />;
  const done = played.completed === games.length;
  const game = openAll ? gameByCode(from?.afterGame) : undefined;
  const after = game?.chapter === c ? game : games.filter((g) => g.chapter === c).at(-1)!;
  const next = played.nextAfter(after.code);
  return (
    <ComicStrip
      chapter={c}
      sound={state.sound}
      language={state.language}
      lastHint={done ? "ending" : "map"}
      onDone={() => {
        finishComic(c);
        seeStory("watched", c);
        navigate(done ? paths.ending : paths.exploration, { replace: true, state: { code: next } });
      }}
    />
  );
}
