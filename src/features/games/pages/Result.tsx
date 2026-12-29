import type { CSSProperties } from "react";
import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { Confetti } from "../../../shared/ui/Confetti";
import { Missing } from "../../../shared/ui/Missing";
import { Unlock } from "../../base";
import { NearbyChoices, gameSecrets, requiredStars, usePlaces } from "../../places";
import { useGameStore } from "../../progress";
import { gameByCode, games } from "../data/games";
import { resultTips } from "../data/resultTips";
import { validPreview } from "../engine/GameEngine";
import { MoodPopo } from "../../../shared/ui/MoodPopo";
import { gameTitle, pointsToNextStar, starGoals } from "../model/game";
import { DotTitle } from "../ui/DotTitle";
import { NewBadge } from "../../../shared/ui/NewBadge";
import styles from "./Result.module.scss";

const graphic = (name: string) => "/v8/confirmed/" + name + ".webp";

// 막대에서 별 세 개가 놓이는 자리(%). 별 사이는 필요한 기록에 맞춰 채운다.
// 막대 끝이 별 그림에 가리거나 받은 별이 덜 물들지 않게, 별 앞뒤로 starHalf만큼 비켜 둔다.
const starSpots = [30, 61, 90];
const starHalf = 9;

function StarGauge({ goals, stars, score, unit }: { goals: number[]; stars: number; score: number; unit: string }) {
  const [from, to] = [goals[stars - 1] ?? 0, goals[stars]];
  const [left, right] = [starSpots[stars - 1] ?? 0, starSpots[stars]];
  const part = Math.min(1, Math.max(0, (score - from) / (to - from)));
  const start = stars ? left + starHalf : 0;
  const fill = stars === 3 ? 100 : start + (right - starHalf - start) * part;
  const record = score.toLocaleString("ko-KR") + unit;
  // 기록 글자가 막대 양 끝 밖으로 나가지 않게 글자 폭의 절반만큼 안쪽에 둔다.
  const half = `${record.length * 0.36}em`;
  return (
    <div className={styles.gauge} style={{ "--fill": fill } as CSSProperties}>
      <strong
        className={styles.record}
        style={{ left: `clamp(${half}, ${fill}%, calc(100% - ${half}))` }}
        aria-label={`이번 기록 ${record}`}
      >{record}</strong>
      <div className={styles.track} role="img" aria-label={`별 ${stars}개`}>
        <span><i /></span>
        <b style={{ left: `${fill}%` }} />
        {goals.map((goal, i) => (
          <div key={goal} style={{ left: `${starSpots[i]}%`, "--at": starSpots[i] } as CSSProperties} data-won={i < stars}>
            <img src={graphic(i < stars ? "result-star-dots" : stars ? "result-empty-star-dots" : "result-sad-star-dots")} alt="" />
            <small>{goal.toLocaleString("ko-KR")}{unit}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Result() {
  usePlaces();
  const { runId } = useParams();
  const location = useLocation();
  const { origin: discoveryOrigin, onReturnLink } = useDiscoveryHistory();
  const { state, nextAfter, cleared, completed, pendingChapter } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = gameByCode(run?.code);
  if (!run || !game || (run.stars > 0 && !cleared(game.code))) return <Missing />;
  const { code } = game;
  const preview = validPreview(location.state?.preview) ? location.state.preview : undefined;
  const points = (score: number) => score.toLocaleString("ko-KR") + run.unit;
  const need = pointsToNextStar(code, run.stars, run.score);
  const win = run.stars > 0;
  // 거리로 재는 게임은 "가면", 점수나 책을 모으는 게임은 "모으면"
  const more = ["m", "칸"].includes(run.unit) ? "가면" : "모으면";
  const recordHint = run.stars === 3
    ? "별을 다 모았어요!"
    : need > 0
      ? `${points(need)} 더 ${more} 별 ${run.stars + 1}개!`
      : `최고 ${points(Math.max(state.highs[code] ?? 0, run.score))}`;
  const next = nextAfter(code);
  const nextGame = gameByCode(next)!;
  const secrets = gameSecrets(code);
  const requested = secrets.find(p => p.id === location.state?.secretPin);
  const target = { secretPin: requested?.id, discoveryOrigin };
  const earned = secrets.filter(p =>
    requiredStars(p) > run.stars - run.delta && requiredStars(p) <= run.stars
  );
  const extra = !run.first && (earned.find(p => p === requested) ?? earned[0]);
  const primary: { to: string; label: string; sub?: string; next?: boolean } = extra ? { to: paths.discover, label: "지도에서 보기", sub: extra.name + " 열림" } : run.first
    ? { to: href.cards(run.id), label: "카드 받기" }
    : pendingChapter
      ? { to: href.comic(String(pendingChapter)), label: "다음 이야기 보기" }
      : completed === games.length
        ? { to: paths.ending, label: "엔딩 보기" }
        : { to: href.tutorial(next), label: gameTitle(nextGame), next: true };

  return (
    <section
      className={styles.page}
      aria-label={gameTitle(game) + " 결과"}
      data-node-id={win ? run.stars === 3 ? "3624:20365" : "3624:20429" : "3624:20491"}
    >
      {preview && <img className={styles.background} src={preview} alt="" />}
      <header className={styles.header}>
        <Link to={discoveryOrigin?.path ?? paths.exploration} state={{ code }} replace
          aria-label={discoveryOrigin ? "발견으로 돌아가기" : "탐사 맵으로"}
          onClick={onReturnLink}>
          <svg width="30" height="30" viewBox="0 0 26 26" aria-hidden="true">
            <path d="M16.5 4.5 8 13l8.5 8.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        </Link>
        {!preview && <h1>{gameTitle(game)}</h1>}
      </header>
      {win && <Unlock total={run.total} delta={run.delta} />}
      {run.stars === 3 && <Confetti />}
      {win
        ? <img className={styles.rainbow} src={graphic("result-rainbow")} alt="" />
        : <div className={styles.rain}><img src={graphic("result-clouds")} alt="" /></div>}
      <MoodPopo className={styles.popo} color={state.color} mood={!win ? "sad" : run.stars === 3 ? "happy" : "calm"} label={win ? undefined : "속상한 포포"} />
      <DotTitle className={styles.heading} word={win ? "CLEAR!" : "FAILED"} />
      <StarGauge goals={starGoals(code)} stars={run.stars} score={run.score} unit={run.unit} />
      <p className={styles.hint}>{recordHint}</p>
      {win && (game.place ? (
        <details className={styles.nearby}>
          <summary className={styles.tip} aria-label={resultTips[code] + " 근처 여행지"}>{resultTips[code]}</summary>
          <NearbyChoices code={code} />
        </details>
      ) : <p className={styles.tip}>{resultTips[code]}</p>)}
      <footer className={styles.actions}>
        {win ? (
          <>
            <Link to={href.play(code)} state={target} replace>다시 플레이</Link>
            <Link to={primary.to} state={extra ? { focus:extra.id, reveal:true, area:extra.area } : run.first ? target : { discoveryOrigin }} replace className={styles.primary} aria-label={primary.next ? "다음 게임 " + primary.label : undefined}>
              {run.first && <NewBadge className={styles.badge} />}
              {primary.sub && <small>{primary.sub}</small>}
              {primary.next ? <span className={styles.next}>{primary.label}</span> : primary.label}
            </Link>
          </>
        ) : <Link className={styles.primary} to={href.play(code)} state={target} replace>다시 하기</Link>}
      </footer>
    </section>
  );
}
