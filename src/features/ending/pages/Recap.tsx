import "../ending.scss";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { Art, collected } from "../../collection";
import { games } from "../../games";
import { useGameStore } from "../../progress";

export function Recap() {
  const { state, stamps, completed, stars, cleared } = useGameStore();
  const top = games.reduce((a, b) => ((state.plays[a.code] ?? 0) > (state.plays[b.code] ?? 0) ? a : b));
  const plays = games.reduce((n, g) => n + (state.plays[g.code] ?? 0), 0);
  return (
    <div className="rm-recap">
      <Header title="내 서울 탐사 기록" back={paths.base} />
      <section>
        <small>가장 많이 한 게임</small>
        <h2>{plays ? top.code + " " + top.name : "아직 플레이한 게임이 없어요"}</h2>
        <p>{state.plays[top.code] ?? 0}번 플레이</p>
      </section>
      <p>
        게임 플레이 횟수<b>{plays.toLocaleString()}</b>
      </p>
      <p>
        클리어한 게임<b>{completed}</b>
      </p>
      <p>
        모은 별<b>{stars}</b>
      </p>
      <p>
        모은 카드<b>{collected(cleared)}</b>
      </p>
      <Link className="rm-loot" to={paths.collection}>
        <b>
          모은 물건 <span>{completed}개</span>
        </b>
        <div>
          {games
            .filter((g) => cleared(g.code))
            .slice(-4)
            .map((g) => (
              <Art key={g.code} name={g.item} />
            ))}
        </div>
      </Link>
      <Link className="rm-stamps" to={paths.passport}>
        동네 스탬프
        {[1, 2, 3, 4, 5].map((i) => (
          <img
            key={i}
            src={"/v8/" + (stamps.includes(i) ? "stamp" : "empty") + "-" + i + ".webp"}
            alt=""
          />
        ))}
        <span>{stamps.length} / 5</span>
      </Link>
      <Link to={paths.share} className="v-btn">
        이미지 카드로 만들기
      </Link>
      <Link to={paths.base} className="v-btn light">
        기지로 돌아가기
      </Link>
    </div>
  );
}
