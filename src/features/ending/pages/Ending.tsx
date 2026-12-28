import "../ending.scss";
import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Film } from "../../../shared/ui/Film";
import { games } from "../../games";
import { seeFilm, useGameStore } from "../../progress";
import { endingSounds } from "../data/endingSounds";

export function Ending() {
  const { completed } = useGameStore();
  if (completed < games.length) return <Navigate replace to={paths.recovery} />;
  return <Farewell />;
}

function Farewell() {
  const { state } = useGameStore();
  const [intro, setIntro] = useState(true);
  useEffect(() => seeFilm("ending"), []);
  const skip = useCallback(() => setIntro(false), []);
  const { state: from } = useLocation();
  if (intro)
    return (
      <div className="rm-farewell" data-node-id="3188:14118">
        <button onClick={skip}>SKIP</button>
        <Film
          src="/v8/story/ending"
          still="/v8/confirmed/ending-farewell.webp"
          label="우주선에 돌아온 포포"
          onEnd={skip}
          sounds={state.sound ? endingSounds : undefined}
        />
      </div>
    );
  return (
    <div className="rm-ending">
      <h1>
        포포의 여행은 끝났지만,
        <br />
        당신의 여행은 아직
        <br />
        끝나지 않았습니다
      </h1>
      <p>여행, 미니게임, 수집, 꾸미기는 계속할 수 있어요</p>
      <Link to={from?.fromMap ? paths.exploration : paths.base} className="v-btn">
        이어하기
      </Link>
      <Link to={paths.recap} className="v-btn">
        내 기록 돌아보기
      </Link>
    </div>
  );
}
