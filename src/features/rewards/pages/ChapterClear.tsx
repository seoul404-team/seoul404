import { Link, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { Missing } from "../../../shared/ui/Missing";
import { chapters, games } from "../../games";
import { useGameStore } from "../../progress";

export function ChapterClear() {
  const c = Number(useParams().chapterId);
  const { stamps, completed } = useGameStore();
  if (!chapters[c - 1]) return <Missing />;
  const won = stamps.includes(c);
  const pct = (n: number) => Math.round((n * 100) / games.length) + "%";
  const circuitRatio = Math.max(0, stamps.length - 1) / Math.max(1, chapters.length - 1);
  return (
    <div className={"ga-clear" + (won ? " ga-celebrate" : "")} data-node-id={won ? "3188:13027" : undefined} data-chapter={c}>
      {won ? <img className="ga-celebration-heading" src="/v8/confirmed/result-clear.webp" alt="CLEAR!" /> : <h1>{chapters[c - 1]}</h1>}
      <img alt="" src={"/v8/" + (won ? "stamp" : "empty") + "-" + c + ".webp"} />
      <h2>
        {chapters[c - 1]} 스탬프{won ? "를 받았어요!" : ""}
      </h2>
      <small>
        {won ? "마이의 여권에 찍혔어요" : "이 동네의 모든 게임을 클리어하세요"} · {stamps.length} / 5
      </small>
      <div className="ga-meter">
        <p>
          서울 데이터 복구율<b>{pct(completed)}</b>
        </p>
        {won ? (
          <div className="ga-chapter-circuit" role="img" aria-label={`챕터 스탬프 ${stamps.length} / ${chapters.length}`}>
            <span style={{ width: `calc(${circuitRatio * 100}% - ${circuitRatio * 36}px)` }} />
            {chapters.map((_, index) => <img key={index} src={`/v8/confirmed/${stamps.includes(index + 1) ? "star-gold" : "star-empty"}.webp`} alt="" />)}
          </div>
        ) : <div><span style={{ width: pct(completed) }} /></div>}
      </div>
      <Link to={paths.recovery} className="ga-circuit">
        <i />
        <span>
          {won ? "고양이 회로에 큰 별이 켜졌어요" : "회로 복구하기"}
          <small>
            {chapters[c - 1]} · 다섯 개 중 {["첫", "두", "세", "네", "다섯"][c - 1]} 번째
          </small>
        </span>
      </Link>
      {won && <img className="ga-celebration-popo" src="/v8/confirmed/result-happy.webp" alt="" />}
      <footer>
        <Link to={paths.passport}>여권에서 보기</Link>
        <Link className="v-btn" to={won ? href.comic(String(c)) : paths.gameList} state={{ chapter: c }}>
          {won ? "다음 이야기 보기" : "게임 목록 보기"}
        </Link>
      </footer>
      {won && <Confetti />}
    </div>
  );
}
