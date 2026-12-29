import "../rewards.scss";
import { Link, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { MoodPopo } from "../../../shared/ui/MoodPopo";
import { Star } from "../../../shared/ui/Star";
import { Missing } from "../../../shared/ui/Missing";
import { chapters, games } from "../../games";
import { useGameStore } from "../../progress";

export function ChapterClear() {
  const c = Number(useParams().chapterId);
  const { state, stamps, completed } = useGameStore();
  const area = chapters[c - 1];
  if (!area) return <Missing />;
  const won = stamps.includes(c);
  const latest = state.runs.find((r) => r.first && r.stars);
  const justWon = won && latest?.chapterClear && games.some((g) => g.code === latest.code && g.chapter === c);
  const pct = (n: number) => Math.round((n * 100) / games.length) + "%";
  const circuitRatio = Math.max(0, stamps.length - 1) / Math.max(1, chapters.length - 1);
  return (
    <div className="ga-clear ga-celebrate" data-node-id={won ? "3188:13027" : undefined} data-chapter={c}>
      {won ? (
        <img className="ga-celebration-heading" src="/v8/confirmed/result-clear.webp" alt="CLEAR!" />
      ) : <h1>{area}</h1>}
      <img className="ga-stamp" alt="" src={`/v8/confirmed/${won ? "stamp" : "empty"}-${c}.webp`} />
      <h2>{area} 스탬프{won ? "를 받았어요!" : ""}</h2>
      <small>
        {won ? "마이에 찍혔어요" : "이 동네의 모든 게임을 클리어하세요"} · {stamps.length} / {chapters.length}
      </small>
      <Link to={paths.recovery} className="ga-meter">
        <p>
          서울 데이터 복구율
          <b>{justWon ? `${pct(completed - 1)} → ` : ""}{pct(completed)}</b>
        </p>
        <div className="ga-chapter-circuit" role="img" aria-label={`챕터 스탬프 ${stamps.length} / ${chapters.length}`}>
          <span style={{ width: `calc(${circuitRatio * 100}% - ${circuitRatio * 36}px)` }} />
          {chapters.map((name, index) => (
            <Star key={name} size={36} won={index < stamps.length} />
          ))}
        </div>
        <small>{won ? `${area} 데이터를 모두 되찾았어요` : "회로 복구하기"}</small>
      </Link>
      {won && <MoodPopo className="ga-celebration-popo" color={state.color} mood="happy" />}
      <footer>
        <Link to={paths.my}>마이에서 보기</Link>
        <Link to={won ? href.comic(String(c)) : paths.gameList} state={{ chapter: c }}>
          {won ? "다음 이야기 보기" : "게임 목록 보기"}
        </Link>
      </footer>
      {won && <Confetti />}
    </div>
  );
}
