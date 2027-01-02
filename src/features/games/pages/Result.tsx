import { type CSSProperties, useEffect, useState } from "react";
import { Link, useLocation, useNavigationType, useParams } from "react-router";
import { useSounds } from "../../../shared/audio/useSounds";
import { failedSounds } from "../data/failedSounds";
import { href, paths } from "../../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { Confetti } from "../../../shared/ui/Confetti";
import { Missing } from "../../../shared/ui/Missing";
import { AchievementToast } from "../../collection";
import { Unlock } from "../../base";
import { NearbyChoices, gameSecrets, hasNearby, requiredStars, useDiscoveryCopy, usePlaces } from "../../places";
import { useGameStore, useLanguage } from "../../progress";
import { gameByCode, games } from "../data/games";
import { gameCopy } from "../data/copy";
import { validPreview } from "../engine/GameEngine";
import { MoodPopo } from "../../../shared/ui/MoodPopo";
import { pointsToNextStar, starGoals } from "../model/game";
import { DotTitle } from "../ui/DotTitle";
import { NewBadge } from "../../../shared/ui/NewBadge";
import styles from "./Result.module.scss";

const graphic = (name: string) => "/v8/confirmed/" + name + ".webp";

// 막대에서 별 세 개가 놓이는 자리(%). 별 사이는 필요한 기록에 맞춰 채운다.
// 막대 끝이 별 그림에 가리거나 받은 별이 덜 물들지 않게, 별 앞뒤로 starHalf만큼 비켜 둔다.
const starSpots = [30, 61, 90];
const starHalf = 9;

function StarGauge({ goals, stars, score, unit }: { goals: number[]; stars: number; score: number; unit: string }) {
  const { t, points } = gameCopy(useLanguage());
  const [from, to] = [goals[stars - 1] ?? 0, goals[stars]];
  const [left, right] = [starSpots[stars - 1] ?? 0, starSpots[stars]];
  const part = Math.min(1, Math.max(0, (score - from) / (to - from)));
  const start = stars ? left + starHalf : 0;
  const fill = stars === 3 ? 100 : start + (right - starHalf - start) * part;
  const record = points(score, unit);
  // 기록 글자가 막대 양 끝 밖으로 나가지 않게 글자 폭의 절반만큼 안쪽에 둔다.
  const half = `${record.length * 0.36}em`;
  return (
    <div className={styles.gauge} style={{ "--fill": fill } as CSSProperties}>
      <strong
        className={styles.record}
        style={{ left: `clamp(${half}, ${fill}%, calc(100% - ${half}))` }}
        aria-label={t("record", record)}
      >{record}</strong>
      <div className={styles.track} role="img" aria-label={t("stars", stars)}>
        <span><i /></span>
        <b style={{ left: `${fill}%` }} />
        {goals.map((goal, i) => (
          <div key={goal} style={{ left: `${starSpots[i]}%`, "--at": starSpots[i] } as CSSProperties} data-won={i < stars}>
            <img src={graphic(i < stars ? "result-star-dots" : stars ? "result-empty-star-dots" : "result-sad-star-dots")} alt="" />
            <small>{points(goal, unit)}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function ShareResult({ text }: { text: string }) {
  const { t } = gameCopy(useLanguage());
  const [status, setStatus] = useState<"idle" | "busy" | "copied" | "manual">("idle");
  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function share() {
    if (status === "busy") return;
    setStatus("busy");
    const payload = { text };
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(payload))) {
        await navigator.share(payload);
        setStatus("idle");
        return;
      }
    } catch (error) {
      // 공유 창에서 취소한 경우 클립보드를 변경하지 않는다.
      if (error && typeof error === "object" && "name" in error && error.name === "AbortError") {
        setStatus("idle");
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return (
    <div className={styles.share}>
      <button type="button" onClick={share} disabled={status === "busy"}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M9 1h2v2h2v2h2v2h-3V6h-1v7H9V6H8v1H5V5h2V3h2zM2 10h2v6h12v-6h2v7h-1v1H3v-1H2z" />
        </svg>
        <span aria-live="polite">{status === "copied" ? t("copied") : t("share")}</span>
      </button>
      {status === "manual" && (
        <label>
          <span role="status">{t("manualCopy")}</span>
          <textarea readOnly rows={2} value={text} onFocus={event => event.currentTarget.select()} />
        </label>
      )}
    </div>
  );
}

// 업적 알림을 눌러 도감에 다녀온 판에서는 이미 닫은 해금 창을 다시 띄우지 않는다.
const openedAward = new Set<string>();

export function Result() {
  usePlaces();
  const { tr } = useDiscoveryCopy();
  const { runId } = useParams();
  const location = useLocation();
  const { origin: discoveryOrigin, onReturnLink } = useDiscoveryHistory();
  const { state, nextAfter, cleared, completed, pendingChapter, openAll } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = gameByCode(run?.code);
  // 플레이 직후에는 REPLACE로 진입한다. 새로고침이나 기록 재방문에서는 울리지 않는다.
  const justPlayed = useNavigationType() === "REPLACE" && location.state?.playedRun === runId;
  useSounds(justPlayed && game && run?.stars === 0 && state.sound ? failedSounds : undefined);
  if (!run || !game || (run.stars > 0 && !cleared(game.code))) return <Missing />;
  const { code } = game;
  const { t, title, travelTip, points: format, lang } = gameCopy(state.language);
  const preview = validPreview(location.state?.preview) ? location.state.preview : undefined;
  const points = (score: number) => format(score, run.unit);
  const need = pointsToNextStar(code, run.stars, run.score);
  const editing = discoveryOrigin?.path === paths.customize;
  const exitProps = { to: discoveryOrigin?.path ?? paths.exploration, state: { code }, replace: true, onClick: onReturnLink };
  const win = run.stars > 0;
  // 거리로 재는 게임은 "가면", 점수나 책을 모으는 게임은 "모으면"
  const more = ["m", "칸"].includes(run.unit) ? "needGo" : "needGet";
  const recordHint = run.stars === 3
    ? t("perfect")
    : need > 0
      ? t(more, points(need), run.stars + 1)
      : t("best", points(Math.max(state.highs[code] ?? 0, run.score)));
  const next = nextAfter(code);
  const nextGame = gameByCode(next)!;
  const secrets = gameSecrets(code);
  const requested = secrets.find(p => p.id === location.state?.secretPin);
  const target = { secretPin: requested?.id, discoveryOrigin };
  const earned = secrets.filter(p =>
    requiredStars(p) > run.stars - run.delta && requiredStars(p) <= run.stars
  );
  const cards = run.first || openAll;
  const extra = !cards && (earned.find(p => p === requested) ?? earned[0]);
  const primary: { to: string; label: string; sub?: string; next?: boolean } = extra ? { to: paths.discover, label: t("onMap"), sub: t("opened", tr(extra.name)) } : cards
    ? { to: href.cards(run.id), label: t(run.first ? "getCards" : "viewCards") }
    : pendingChapter
      ? { to: href.comic(String(pendingChapter)), label: t("story") }
      : completed === games.length
        ? { to: paths.ending, label: t("ending") }
        : { to: href.tutorial(next), label: title(nextGame), next: true };

  return (
    <section
      className={styles.page}
      lang={lang}
      aria-label={t("result", title(game))}
      data-node-id={win ? run.stars === 3 ? "3624:20365" : "3624:20429" : "3624:20491"}
    >
      {preview && <img className={styles.background} src={preview} alt="" />}
      <header className={styles.header}>
        {win && (
          <Link {...exitProps}
            aria-label={editing ? t("backToRoom") : discoveryOrigin ? t("backToDiscover") : t("toMap")}>
            <svg width="30" height="30" viewBox="0 0 26 26" aria-hidden="true">
              <path d="M16.5 4.5 8 13l8.5 8.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          </Link>
        )}
        {!preview && <h1>{title(game)}</h1>}
      </header>
      {win && !openAll && !openedAward.has(run.id) && <Unlock total={run.total} delta={run.delta} />}
      {!openAll && <AchievementToast key={"toast-" + run.id} runId={run.id} onOpen={() => openedAward.add(run.id)} />}
      {run.stars === 3 && <Confetti />}
      {win
        ? <img className={styles.rainbow} src={graphic("result-rainbow")} alt="" />
        : <div className={styles.rain}><img src={graphic("result-clouds")} alt="" /></div>}
      <MoodPopo className={styles.popo} color={state.color} mood={!win ? "sad" : run.stars === 3 ? "happy" : "calm"} label={win ? undefined : t("sadPopo")} />
      <DotTitle className={styles.heading} word={win ? "CLEAR!" : "FAILED"} />
      <StarGauge goals={starGoals(code)} stars={run.stars} score={run.score} unit={run.unit} />
      <p className={styles.hint}>{recordHint}</p>
      <ShareResult key={run.id} text={`SEOUL404 · ${title(game)}\n${t("myScore")} ${points(run.score)} · ${t("stars", run.stars)}`} />
      {win && (hasNearby(code) ? (
        <details className={styles.nearby}>
          <summary className={styles.tip} aria-label={t("nearby", travelTip(code))}>{travelTip(code)}</summary>
          <NearbyChoices code={code} />
        </details>
      ) : <p className={styles.tip}>{travelTip(code)}</p>)}
      <footer className={styles.actions} data-clear={win}>
        {win ? (
          <>
            <Link to={primary.to} state={extra ? { focus:extra.id, reveal:true, area:extra.area } : cards ? target : { discoveryOrigin }} replace className={styles.primary} aria-label={primary.next ? t("nextGame", primary.label) : undefined}>
              {run.first && <NewBadge className={styles.badge} />}
              {primary.sub && <small>{primary.sub}</small>}
              {primary.next ? <span className={styles.next}>{primary.label}</span> : primary.label}
            </Link>
            <Link {...exitProps}>{t("exit")}</Link>
            <Link to={href.play(code)} state={target} replace>{t("replay")}</Link>
          </>
        ) : (
          <>
            <Link {...exitProps}>{t(editing ? "backToRoom" : "exit")}</Link>
            <Link className={styles.primary} to={href.play(code)} state={target} replace>{t("again")}</Link>
          </>
        )}
      </footer>
    </section>
  );
}
