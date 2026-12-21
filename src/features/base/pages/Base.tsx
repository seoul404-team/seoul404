import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Art } from "../../collection";
import { games } from "../../games";
import { useGameStore } from "../../progress";
import { useRecovery } from "../hooks/useRecovery";
import { availableDecor } from "../model/decor";
import { Scene } from "../ui/Scene";

export function Base() {
  const { state, completed, stars, cleared } = useGameStore();
  const { name, percent, hint, action, resume } = useRecovery();
  const { equipped } = availableDecor(state.equipped, stars, cleared);
  return (
    <div className="rm-page">
      <div className="rm-hero">
        <Scene items={equipped} />
        <div className="rm-title">
          <h1>포포의 기지</h1>
          <Link to={paths.customize} state={{ tab: 0 }}>
            ★ {stars} ·{" "}
            {stars >= 15 ? "착용 아이템 모두 획득" : "다음 아이템까지 " + (5 - (stars % 5)) + "개"}
          </Link>
        </div>
        <Link className="rm-edit" to={paths.customize}>
          꾸미기
        </Link>
      </div>
      <section className="rm-panel">
        <Link className="rm-progress" to={paths.recovery}>
          <b>
            서울 데이터 복구율 <strong>{percent}%</strong>
          </b>
          <span>
            {games.map((g) => (
              <i key={g.code} data-lit={cleared(g.code)} />
            ))}
          </span>
          {hint}
        </Link>
        <Link className="rm-play" {...resume}>
          <span>
            {action ?? "게임하기"}
            <small>{action ? name : (completed ? "이어서 하기 · " : "시작하기 · ") + name}</small>
          </span>
          <b>›</b>
        </Link>
        <Link className="rm-goods" to={paths.collection}>
          <b>모은 물건</b>
          {games
            .filter((g) => cleared(g.code))
            .slice(-4)
            .map((g) => (
              <Art key={g.code} name={g.item} />
            ))}
          <span>
            {completed} / {games.length} 〉
          </span>
        </Link>
        <Link className="rm-trip" to={paths.tripDates}>
          여행 날짜 <span>{state.trip ? state.trip.start + " ~ " + state.trip.end : "설정하기"} 〉</span>
        </Link>
      </section>
    </div>
  );
}
