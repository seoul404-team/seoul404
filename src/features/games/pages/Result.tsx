import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { Unlock } from "../../base";
import { NearbyChoices } from "../../places";
import { useGameStore } from "../../progress";
import { games } from "../data/games";
import { validPreview } from "../engine/GameEngine";
import { gameTitle, maxStars, pointsToNextStar } from "../model/game";
import styles from "./Result.module.scss";

const graphic = (name: string) => "/v8/confirmed/" + name + ".webp";

export function Result() {
  const { runId } = useParams();
  const location = useLocation();
  const { state, next, canPlay, cleared, completed, pendingChapter } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = games.find((g) => g.code === run?.code);
  if (!run || !game || !canPlay(game.code) || (run.stars > 0 && !cleared(game.code))) return <Missing />;
  const { code } = game;
  const preview = validPreview(location.state?.preview) ? location.state.preview : undefined;
  const points = run.score.toLocaleString("ko-KR");
  const need = Math.max(0, pointsToNextStar(code, run.stars, run.score));
  const win = run.stars > 0;
  const tier = Math.floor(run.total / 5);
  const towards = run.total >= 15 ? 5 : run.total % 5;
  const nextTitle = games.find((g) => g.code === next);
  const primary = run.first
    ? { to: href.cards(run.id), label: "받은 카드 보기", sub: `카드 ${game.place ? 2 : 1}장 획득` }
    : pendingChapter
      ? { to: href.comic(String(pendingChapter)), label: "다음 이야기 보기" }
      : completed === games.length
        ? { to: paths.ending, label: "엔딩 보기" }
        : { to: href.tutorial(next), label: "다음 게임 하기", sub: nextTitle && gameTitle(nextTitle) };

  return (
    <section className={styles.page} data-win={win} data-node-id={win ? run.stars === 3 ? "3624:20365" : "3624:20429" : "3624:20491"}>
      {preview && <img className={styles.background} src={preview} alt="" />}
      <header className={styles.header}>
        <Link to={paths.exploration} state={{ code }} replace aria-label="탐사 맵으로">‹</Link>
        <h1>{gameTitle(game)}</h1>
      </header>
      {win ? (
        <>
          <Unlock total={run.total} delta={run.delta} />
          <div className={styles.stars} role="img" aria-label={`별 ${run.stars}개`}>
            {run.stars === 3 ? <img className={styles.wholeStars} src={graphic("result-stars")} alt="" /> :
              [1, 2, 3].map((n) => <img key={n} src={graphic(n <= run.stars ? "result-star" : "result-empty-star")} alt="" />)}
          </div>
          <img className={styles.heading} src={graphic("result-clear")} alt="CLEAR!" />
          <img className={styles.popo} src={graphic(run.stars === 3 ? "result-happy" : "result-popo")} alt="" />
          <div className={styles.score}>
            <strong>{points}{run.unit === "점" ? "" : run.unit}</strong>
            <small>{run.stars < 3 ? `별 ${run.stars + 1}개까지 ${need.toLocaleString("ko-KR")}${run.unit} 더` : run.record ? "최고 기록" : "별 3개를 모았어요!"}</small>
          </div>
          <div className={styles.meter}>
            <div><b>획득한 별 +{run.delta}</b><span>전체 ★ {run.total} / {maxStars}</span></div>
            <div className={styles.tier} aria-label={`착용 아이템 해금 진행 ${towards} / 5`}>
              {[1, 2, 3, 4, 5].map((n) => <img key={n} src={graphic(n <= towards ? "star-small" : "star-empty-small")} alt="" />)}
              <small>{tier >= 3 ? "모두 획득" : `${5 - towards}개 더 모으면 열려요`}</small>
            </div>
          </div>
          <p className={styles.tip}>💡 {game.tip}</p>
          <div className={styles.nearby}><NearbyChoices code={code} /></div>
          <footer className={styles.actions}>
            <Link to={href.play(code)} replace>다시 플레이</Link>
            <Link to={primary.to} replace className={styles.primary}>
              {primary.label}{primary.sub && <small>{primary.sub}</small>}
            </Link>
          </footer>
        </>
      ) : (
        <>
          <img className={styles.rain} src={graphic("result-rain")} alt="" />
          <img className={styles.heading} src={graphic("result-failed")} alt="FAILED" />
          <div className={styles.failureStars} role="img" aria-label="별 0개">
            {[1, 2, 3].map((n) => <img key={n} src={graphic("result-sad-star")} alt="" />)}
          </div>
          <img className={styles.popo} src={graphic("result-sad")} alt="속상한 포포" />
          <div className={styles.failureText}>
            <h2>아깝다냥!</h2>
            <p>이번 기록 {points}{run.unit} · 별 0개</p>
            <p>별 1개까지 {need.toLocaleString("ko-KR")}{run.unit} 더!</p>
          </div>
          <footer className={styles.actions}>
            <Link className={styles.primary} to={href.play(code)} replace>다시 하기</Link>
          </footer>
        </>
      )}
    </section>
  );
}
