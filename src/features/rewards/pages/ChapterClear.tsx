import "../rewards.scss";
import { Link, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { MoodPopo } from "../../../shared/ui/MoodPopo";
import { Star } from "../../../shared/ui/Star";
import { Missing } from "../../../shared/ui/Missing";
import { chapters, gameCopy, games } from "../../games";
import { useGameStore } from "../../progress";

export function ChapterClear() {
  const c = Number(useParams().chapterId);
  const { state, stamps, completed } = useGameStore();
  if (!chapters[c - 1]) return <Missing />;
  const { t, area: areaName, lang } = gameCopy(state.language);
  const area = areaName(c);
  const won = stamps.includes(c);
  const latest = state.runs.find((r) => r.first && r.stars);
  const justWon = won && latest?.chapterClear && games.some((g) => g.code === latest.code && g.chapter === c);
  const pct = (n: number) => Math.round((n * 100) / games.length) + "%";
  const circuitRatio = Math.max(0, stamps.length - 1) / Math.max(1, chapters.length - 1);
  return (
    <div className="ga-clear ga-celebrate" lang={lang} data-node-id={won ? "3188:13027" : undefined} data-chapter={c}>
      {won ? (
        <img className="ga-celebration-heading" src="/v8/confirmed/result-clear.webp" alt="CLEAR!" />
      ) : <h1>{area}</h1>}
      <img className="ga-stamp" alt="" src={`/v8/confirmed/${won ? "stamp" : "empty"}-${c}.webp`} />
      <h2>{t(won ? "gotStamp" : "stamp", area)}</h2>
      <small>
        {t(won ? "stamped" : "stampHow")} · {stamps.length} / {chapters.length}
      </small>
      <Link to={paths.recovery} className="ga-meter">
        <p>
          {t("recovery")}
          <b>{justWon ? `${pct(completed - 1)} → ` : ""}{pct(completed)}</b>
        </p>
        <div className="ga-chapter-circuit" role="img" aria-label={t("stampCount", stamps.length, chapters.length)}>
          <span style={{ width: `calc(${circuitRatio * 100}% - ${circuitRatio * 36}px)` }} />
          {chapters.map((name, index) => (
            <Star key={name} size={36} won={index < stamps.length} />
          ))}
        </div>
        <small>{won ? t("areaDone", area) : t("restore")}</small>
      </Link>
      {won && <MoodPopo className="ga-celebration-popo" color={state.color} mood="happy" />}
      <footer>
        <Link to={paths.my}>{t("seeMy")}</Link>
        <Link to={won ? href.comic(String(c)) : paths.gameList} state={{ chapter: c }}>
          {t(won ? "story" : "seeList")}
        </Link>
      </footer>
      {won && <Confetti />}
    </div>
  );
}
