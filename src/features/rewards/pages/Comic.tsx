import { useMemo } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { games } from "../../games";
import { finishComic, seeStory, useGameStore } from "../../progress";
import { ComicStrip } from "../../story";
import { parseChapterId } from "../model/chapterId";

export function Comic() {
  const c = parseChapterId(useParams().chapterId);
  const redirectState = useMemo(() => ({ chapter: c }), [c]);
  const navigate = useNavigate();
  const { state, completed, nextAfter, stamps } = useGameStore();
  if (c === undefined) return <Missing />;
  if (!stamps.includes(c)) return <Navigate replace to={paths.gameList} state={redirectState} />;
  const done = completed === games.length;
  const next = nextAfter(games.filter((g) => g.chapter === c).at(-1)!.code);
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
