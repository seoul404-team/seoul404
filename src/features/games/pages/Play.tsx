import { useMemo, useState } from "react";
import "../loading.scss";
import { Navigate, useNavigate, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { finish, useGameStore } from "../../progress";
import { games } from "../data/games";
import { SecretIntro } from "./SecretIntro";
import { GameEngine } from "../engine/GameEngine";

export function Play({ tutorial = false }: { tutorial?: boolean }) {
  const { gameId } = useParams();
  const redirectState = useMemo(() => ({ code: gameId }), [gameId]);
  const game = games.find((g) => g.code === gameId);
  const { state, canPlay } = useGameStore();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  if (!game) return <Missing />;
  const code = game.code;
  if (!canPlay(code)) return <Navigate replace to={paths.exploration} state={redirectState} />;
  const intro = tutorial && code === "1-1";
  if (intro && !ready) return <SecretIntro game={game} start={() => setReady(true)} />;
  return (
    <GameEngine
      key={code + String(tutorial)}
      code={code}
      showTutorial={tutorial && !intro}
      colorIndex={state.color}
      sound={state.sound}
      bestScore={state.highs[code] ?? 0}
      onExit={() => navigate(paths.exploration, { state: { code }, replace: true })}
      onFinish={({ preview, ...score }) => {
        const id = Date.now().toString(36);
        if (!finish(game, id, score)) return;
        navigate(href.result(id), { replace: true, state: preview ? { preview } : undefined });
      }}
    />
  );
}
