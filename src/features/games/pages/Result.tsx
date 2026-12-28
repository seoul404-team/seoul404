import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { Missing } from "../../../shared/ui/Missing";
import { Unlock } from "../../base";
import { NearbyChoices, gameSecrets, requiredStars } from "../../places";
import { useGameStore } from "../../progress";
import { games } from "../data/games";
import { resultTips } from "../data/resultTips";
import { validPreview } from "../engine/GameEngine";
import popo from "../engine/media/pause-popo.webp";
import { gameTitle, maxStars, pointsToNextStar, starsPerItem } from "../model/game";
import styles from "./Result.module.scss";

const graphic = (name: string) => "/v8/confirmed/" + name + ".webp";

function RewardMeter({ total, delta }: { total: number; delta: number }) {
  // 별 네 칸을 채우면 마지막 자물쇠가 열립니다. 착용 아이템은 모두 세 개입니다.
  const last = 3 * starsPerItem;
  const before = total - delta;
  const unlocked = Math.floor(total / starsPerItem) > Math.floor(before / starsPerItem) && before < last;
  const complete = total >= last;
  const open = unlocked || complete;
  const progress = open ? starsPerItem : total % starsPerItem;
  return (
    <div className={styles.meter}>
      <div><b>별 +{delta}</b><span>전체 {total} / {maxStars}</span></div>
      <div className={styles.tier} data-open={open} data-unlocked={unlocked}>
        <div role="img" aria-label={`착용 아이템 해금 진행 ${progress} / ${starsPerItem}`}>
          {[1, 2, 3, 4].map((n) => (
            <img key={n} src={`/v8/stars/slot-${n <= progress ? "" : "empty-"}24.svg`} alt="" />
          ))}
          <img className={styles.lock} src={graphic(open ? "result-open" : "result-lock")} alt="" />
        </div>
        <span>{unlocked ? "꾸미기 아이템이 열렸어요!" : complete ? "모두 획득" : `${starsPerItem - progress}개 더 모으면 꾸미기 열림`}</span>
      </div>
    </div>
  );
}

export function Result() {
  const { runId } = useParams();
  const location = useLocation();
  const { state, nextAfter, cleared, completed, pendingChapter } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = games.find((g) => g.code === run?.code);
  if (!run || !game || (run.stars > 0 && !cleared(game.code))) return <Missing />;
  const { code } = game;
  const preview = validPreview(location.state?.preview) ? location.state.preview : undefined;
  const points = (score: number) => score.toLocaleString("ko-KR") + run.unit;
  const need = pointsToNextStar(code, run.stars, run.score);
  const win = run.stars > 0;
  const recordHint = need > 0
    ? `별 ${run.stars + 1}개까지 ${points(need)} 더${win ? "" : "!"}`
    : `최고 ${points(Math.max(state.highs[code] ?? 0, run.score))}`;
  const next = nextAfter(code);
  const nextGame = games.find((g) => g.code === next)!;
  const secrets = gameSecrets(code);
  const requested = secrets.find(p => p.id === location.state?.secretPin);
  const target = requested && { secretPin: requested.id };
  const earned = secrets.filter(p =>
    requiredStars(p) > run.stars - run.delta && requiredStars(p) <= run.stars
  );
  const extra = !run.first && (earned.find(p => p === requested) ?? earned[0]);
  const opened = secrets.some((p) => requiredStars(p) <= run.stars);
  const primary = extra ? { to: paths.discover, label: "지도에서 보기", sub: extra.name + " 열림" } : run.first
    ? { to: href.cards(run.id), label: "카드 받기", sub: opened ? "숨은 명소가 열렸어요" : `카드 ${game.place ? 2 : 1}장 획득` }
    : pendingChapter
      ? { to: href.comic(String(pendingChapter)), label: "다음 이야기 보기" }
      : completed === games.length
        ? { to: paths.ending, label: "엔딩 보기" }
        : { to: href.tutorial(next), label: gameTitle(nextGame), sub: "다음 게임" };

  return (
    <section
      className={styles.page}
      aria-label={gameTitle(game) + " 결과"}
      data-node-id={win ? run.stars === 3 ? "3624:20365" : "3624:20429" : "3624:20491"}
    >
      {preview && <img className={styles.background} src={preview} alt="" />}
      <header className={styles.header}>
        <Link to={paths.exploration} state={{ code }} replace aria-label="탐사 맵으로">
          <svg width="30" height="30" viewBox="0 0 26 26" aria-hidden="true">
            <path d="M16.5 4.5 8 13l8.5 8.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        </Link>
        {!preview && <h1>{gameTitle(game)}</h1>}
      </header>
      {win ? (
        <>
          <Unlock total={run.total} delta={run.delta} />
          {run.stars === 3 && <Confetti />}
          <div className={styles.stars} role="img" aria-label={`별 ${run.stars}개`}>
            {run.stars === 3 ? <img className={styles.wholeStars} src={graphic("result-stars")} alt="" /> :
              [1, 2, 3].map((n) => <img key={n} src={graphic(n <= run.stars ? "result-star" : "result-empty-star")} alt="" />)}
          </div>
          <img className={styles.heading} src={graphic("result-clear")} alt="CLEAR!" />
          <img className={styles.popo} src={run.stars === 3 ? graphic("result-happy") : popo} alt="" />
          <div className={styles.score}>
            <strong>{points(run.score)}</strong>
            <small>{recordHint}</small>
          </div>
          <RewardMeter total={run.total} delta={run.delta} />
          {game.place ? (
            <details className={styles.nearby}>
              <summary className={styles.tip} aria-label={resultTips[code] + " 근처 여행지"}>{resultTips[code]}</summary>
              <NearbyChoices code={code} />
            </details>
          ) : <p className={styles.tip}>{resultTips[code]}</p>}
          <footer className={styles.actions}>
            <Link to={href.play(code)} state={target} replace>다시 플레이</Link>
            <Link to={primary.to} state={extra ? { focus:extra.id, reveal:true, area:extra.area } : run.first ? target : undefined} replace className={styles.primary}>
              {primary.sub && <small>{primary.sub}</small>}{primary.label}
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
            <p>이번 기록 {points(run.score)} · 별 0개</p>
            <p>{recordHint}</p>
          </div>
          <footer className={styles.actions}>
            <Link className={styles.primary} to={href.play(code)} state={target} replace>다시 하기</Link>
          </footer>
        </>
      )}
    </section>
  );
}
