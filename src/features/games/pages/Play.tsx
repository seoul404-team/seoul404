import { useMemo, useState } from "react";
import "../loading.scss";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { gameSecrets } from "../../places";
import { finish, useGameStore } from "../../progress";
import { games } from "../data/games";
import { GameIntro } from "./GameIntro";
import { GameEngine } from "../engine/GameEngine";

export function Play({ tutorial = false }: { tutorial?: boolean }) {
  const { gameId } = useParams();
  const redirectState = useMemo(() => ({ code: gameId }), [gameId]);
  const game = games.find((g) => g.code === gameId);
  const { state, canPlay } = useGameStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [ready, setReady] = useState<string>();
  if (!game) return <Missing />;
  const code = game.code;
  if (!canPlay(code)) return <Navigate replace to={paths.exploration} state={redirectState} />;
  if (tutorial && ready !== code) return <GameIntro game={game} start={() => setReady(code)} />;
  return (
    <GameEngine
      key={code + String(tutorial)}
      code={code}
      // 안내는 한 판을 끝내기 전까지만 자동으로 띄운다. 그 뒤에는 일시정지의 '하는 법'으로 다시 본다.
      showTutorial={tutorial && !state.plays[code]}
      colorIndex={state.color}
      sound={state.sound}
      bestScore={state.highs[code] ?? 0}
      onExit={() => navigate(paths.exploration, { state: { code }, replace: true })}
      onFinish={({ preview, ...score }) => {
        const id = Date.now().toString(36);
        if (!finish(game, id, score)) return;
        const secretPin = gameSecrets(code).find(p => p.id === location.state?.secretPin)?.id;
        navigate(href.result(id), { replace: true, state: preview || secretPin ? { preview, secretPin } : undefined });
      }}
    />
  );
}
