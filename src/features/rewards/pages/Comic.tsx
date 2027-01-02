import { useMemo } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { paths } from "../../../shared/navigation/paths";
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
  // 복구 화면의 "마지막 이야기 보기"로 오면 남은 게임이 있어도 엔딩으로 이어진다.
  const done = played.completed === games.length || (c === chapters.length && from?.ending === true);
  const game = openAll ? gameByCode(from?.afterGame) : undefined;
  const after = game?.chapter === c ? game : games.filter((g) => g.chapter === c).at(-1)!;
  const next = gameByCode(played.nextAfter(after.code))!;
  const { t, area: areaName } = gameCopy(state.language);
  return (
    <ComicStrip
      chapter={c}
      sound={state.sound}
      language={state.language}
      nextLabel={done ? t("viewEnding") : t("nextChapter", areaName(next.chapter))}
      nextArrow={!done}
      onDone={() => {
        finishComic(c);
        seeStory("watched", c);
        // 맵에서 다음 동네의 첫 게임 앞에 도착해 그 동네의 말풍선을 보고 시작한다.
        navigate(done ? paths.ending : paths.exploration, { replace: true, state: { code: next.code, discoveryOrigin: from?.discoveryOrigin } });
      }}
    />
  );
}
