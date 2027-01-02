import { useMemo } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { chapters, gameByCode, gameCopy, games } from "../../games";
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
  // 카드 화면의 "마지막 이야기 보기"로 오면 남은 게임이 있어도 엔딩으로 이어진다.
  const done = played.completed === games.length || (c === chapters.length && from?.ending === true);
  const game = openAll ? gameByCode(from?.afterGame) : undefined;
  const after = game?.chapter === c ? game : games.filter((g) => g.chapter === c).at(-1)!;
  const next = gameByCode(played.nextAfter(after.code))!;
  const { t, title } = gameCopy(state.language);
  return (
    <ComicStrip
      chapter={c}
      sound={state.sound}
      language={state.language}
      nextLabel={done ? t("viewEnding") : t("nextGame", title(next))}
      nextArrow={!done}
      onDone={() => {
        finishComic(c);
        seeStory("watched", c);
        // 맵을 거치지 않고 다음 챕터의 게임으로 바로 간다.
        navigate(done ? paths.ending : href.tutorial(next.code), { replace: true, state: { discoveryOrigin: from?.discoveryOrigin } });
      }}
    />
  );
}
