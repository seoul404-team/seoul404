import "../ending.scss";
import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useBack } from "../../../shared/navigation/useBack";
import { Film } from "../../../shared/ui/Film";
import { games } from "../../games";
import { seeFilm, useGameStore } from "../../progress";
import { endingSounds } from "../data/endingSounds";
import { ClosingLogo } from "../ui/ClosingLogo";

export function Ending() {
  const { completed } = useGameStore();
  if (completed < games.length) return <Navigate replace to={paths.recovery} />;
  return <Farewell />;
}

// 영상 마지막 장면. 영상이 끝나면 같은 자리에 그대로 남는다.
const lastScene = "/v8/story/ending-last.webp";

function Farewell() {
  const { state } = useGameStore();
  const [playing, setPlaying] = useState(true);
  useEffect(() => seeFilm("ending"), []);
  const finish = useCallback(() => setPlaying(false), []);
  const { state: from } = useLocation();
  const goBack = useBack(paths.base);
  return (
    <div className={playing ? "rm-farewell" : "rm-ending"} data-node-id="3188:14118">
      <img src={lastScene} alt="" />
      {playing ? (
        <>
          <Film src="/v8/story/ending" still={lastScene} label="우주선에 돌아온 포포" onEnd={finish}
            sounds={state.sound ? endingSounds : undefined} />
          <button onClick={finish}>SKIP</button>
        </>
      ) : (
        <>
          <button onClick={goBack} aria-label="뒤로">
            <img src="/v8/map-back.svg" alt="" />
          </button>
          <header>
            <ClosingLogo />
            <h1>
              포포의 여행은 끝났지만,
              <br />
              당신의 서울은 이제 시작이에요
            </h1>
          </header>
          <Link to={paths.recap} className="v-btn">
            내 기록 돌아보기
          </Link>
          <Link to={from?.fromMap ? paths.exploration : paths.base} className="v-btn">
            {from?.fromMap ? "맵으로" : "기지로"}
          </Link>
        </>
      )}
    </div>
  );
}
