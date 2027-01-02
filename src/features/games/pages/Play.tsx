import { useEffect, useState } from "react";
import "../loading.scss";
import { Navigate, useLocation, useMatch, useNavigate, useParams } from "react-router";
import { wakeSound } from "../../../shared/audio/sound";
import { href, paths } from "../../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { Missing } from "../../../shared/ui/Missing";
import { notifyAchievements } from "../../collection";
import { gameSecrets } from "../../places";
import { finish, seeGuide, useAfterLocalSave, useGameStore } from "../../progress";
import { gameByCode } from "../data/games";
import { GameIntro } from "./GameIntro";
import { GameEngine } from "../engine/GameEngine";

// 시작하기를 누른 뒤 소개 글이 사라지는 시간(ms). loading.scss의 .ga-cover와 같다.
const fade = 200;

export function GameRoute() {
  const { gameId } = useParams();
  const tutorial = useMatch(paths.tutorial) !== null;
  return <Play key={gameId} tutorial={tutorial} />;
}

export function Play({ tutorial = false }: { tutorial?: boolean }) {
  const { gameId } = useParams();
  const { origin: discoveryOrigin, returnToDiscovery } = useDiscoveryHistory();
  const game = gameByCode(gameId);
  const { state, canPlay } = useGameStore();
  const navigate = useNavigate();
  const afterSave = useAfterLocalSave();
  const location = useLocation();
  const [started, setStarted] = useState<string>();
  const [introGone, setIntroGone] = useState<string>();
  const waiting = tutorial && started !== gameId;
  useEffect(() => {
    if (!started) return;
    const timer = setTimeout(() => setIntroGone(started), fade);
    return () => clearTimeout(timer);
  }, [started]);
  if (!game) return <Missing />;
  const code = game.code;
  if (!canPlay(code)) return <Navigate replace to={paths.exploration} state={{ code, discoveryOrigin }} />;
  const exit = () => {
    if (returnToDiscovery()) return;
    if (location.state?.from === paths.exploration) navigate(-1);
    else navigate(paths.exploration, { state: { code }, replace: true });
  };
  // 소개 글은 실제 게임 화면 위에 뜬다. 주소가 바뀌어도 프레임의 부모를 유지한다.
  return (
    <div className="ga-stage">
      <GameEngine
        code={code}
        // 안내를 끝까지 보거나 건너뛰면 다시 띄우지 않는다. 그 뒤에는 일시정지의 물음표로 다시 본다.
        showTutorial={tutorial && !state.plays[code] && !state.guided?.includes(code)}
        onGuided={() => seeGuide(code)}
        onPlaying={() => {
          if (tutorial && !waiting) navigate(href.play(code), { replace: true, state: location.state });
        }}
        colorIndex={state.color}
        sound={state.sound}
        bestScore={state.highs[code] ?? 0}
        hold={waiting}
        onFail={() => { setStarted(code); setIntroGone(code); }}
        onExit={exit}
        onFinish={({ preview, ...score }) => {
          const id = Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join("-");
          if (!finish(game, id, score, notifyAchievements)) return;
          const secretPin = gameSecrets(code).find(p => p.id === location.state?.secretPin)?.id;
          afterSave(() => navigate(href.result(id), { replace: true, state: { preview, secretPin, discoveryOrigin, playedRun: id } }));
        }}
      />
      {tutorial && introGone !== code && (
        <div className="ga-cover" inert={!waiting} data-leaving={!waiting || undefined}>
          <GameIntro
            game={game}
            start={() => {
              if (state.sound) wakeSound();
              setStarted(code);
            }}
            exit={exit}
          />
        </div>
      )}
    </div>
  );
}
