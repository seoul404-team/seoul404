import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";
import { asset } from "../../../shared/assets/room";
import { paths } from "../../../shared/navigation/paths";
import { games } from "../../games";
import { useGameStore } from "../../progress";

export function Ending() {
  const { completed } = useGameStore();
  if (completed < games.length) return <Navigate replace to={paths.recovery} />;
  return <Farewell />;
}

function Farewell() {
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    if (!intro) return;
    const timer = window.setTimeout(() => setIntro(false), 3200);
    return () => window.clearTimeout(timer);
  }, [intro]);
  if (intro)
    return (
      <div className="rm-farewell">
        <button onClick={() => setIntro(false)}>SKIP</button>
        <img src={asset("farewell.webp")} alt="우주선에 돌아온 포포" />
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
      <Link to={paths.base} className="v-btn">
        이어하기
      </Link>
      <Link to={paths.recap} className="v-btn">
        내 기록 돌아보기
      </Link>
    </div>
  );
}
