import { Link, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { Stars } from "../../../shared/ui/Stars";
import { Unlock } from "../../base";
import { NearbyChoices } from "../../places";
import { Art } from "../../collection";
import { useGameStore } from "../../progress";
import { games } from "../data/games";
import { gameTitle, maxStars, pointsToNextStar } from "../model/game";

export function Result() {
  const { runId } = useParams();
  const { state, next, canPlay, cleared, completed, pendingChapter } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = games.find((g) => g.code === run?.code);
  if (!run || !game || !canPlay(game.code) || (run.stars > 0 && !cleared(game.code))) return <Missing />;
  const { code } = game;
  const points = run.score.toLocaleString("ko-KR");
  const map = (
    <Link to={paths.exploration} state={{ code }} replace>
      탐사 맵으로
    </Link>
  );
  if (!run.stars)
    return (
      <section className="ga-fail">
        <h1>아깝다냥!</h1>
        <img src="/v8/cry.svg" width="95" alt="우는 포포" />
        <p>
          이번 기록 {points}
          {run.unit} · 별 0개
        </p>
        <footer>
          <Link to={href.play(code)} replace className="v-btn">
            다시 하기
          </Link>
          {map}
        </footer>
      </section>
    );
  const need = pointsToNextStar(code, run.stars, run.score);
  return (
    <section className="ga-result">
      <Unlock total={run.total} delta={run.delta} />
      <h1>{gameTitle(game)} 클리어!</h1>
      <Stars count={run.stars} large />
      <div className="ga-score">
        <div>
          <small>{run.record && !run.first ? "최고 기록" : "점수"}</small>
          <strong>
            {points}
            {run.unit === "점" ? "" : run.unit}
          </strong>
        </div>
        <small>
          {run.stars < 3
            ? "별 " + (run.stars + 1) + "개까지 " + need + run.unit + " 더"
            : "별 3개를 모았어요!"}
        </small>
      </div>
      <div className="ga-meter">
        <p>
          획득한 별{" "}
          <b>
            +{run.delta}　전체 ★ {run.total} / {maxStars}
          </b>
        </p>
        <div>
          <span style={{ width: (run.total / maxStars) * 100 + "%" }} />
        </div>
        <small>
          {run.total < 15
            ? "별 " + (5 - (run.total % 5)) + "개 더 모으면 착용 아이템이 열려요"
            : "착용 아이템을 모두 모았어요"}
        </small>
      </div>
      {run.first && (
        <Link className="ga-gift" to={href.cards(run.id)}>
          <Art name={game.item} />
          <div>
            카드 {game.place ? 2 : 1}장을 받았어요
            <small>{game.place ? "장소 카드 1장 · " : ""}물건 카드 1장</small>
          </div>
        </Link>
      )}
      <NearbyChoices code={code} />
      <footer>
        {run.first ? (
          <Link className="v-btn" to={href.cards(run.id)} replace>
            받은 카드 보기
          </Link>
        ) : pendingChapter ? (
          <Link className="v-btn" to={href.comic(String(pendingChapter))} replace>
            다음 이야기 보기
          </Link>
        ) : completed === games.length ? (
          <Link className="v-btn" to={paths.ending} replace>
            엔딩 보기
          </Link>
        ) : (
          <Link className="v-btn" to={href.tutorial(next)} replace>
            다음 게임 하기
          </Link>
        )}
        <div>
          <Link to={href.play(code)} replace>
            다시 플레이
          </Link>
          {map}
        </div>
      </footer>
    </section>
  );
}
