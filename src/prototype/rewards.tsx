import { Link, useParams } from "react-router";
import { paths, href } from "../shared/navigation/paths";
import { Missing } from "./ui";
import { chapters, games, useGameStore } from "./store";
import { Art, findPlace } from "./room/art";

export function Rewards() {
  const { runId } = useParams();
  const { state, next } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = games.find((g) => g.code === run?.code);
  if (!run?.first || !game) return <Missing />;
  const place = findPlace(game);
  const destination = run.chapterClear
    ? href.chapterClear(String(game.chapter))
    : run.complete
      ? paths.ending
      : href.tutorial(next);
  const label = run.chapterClear ? "스탬프 받기" : run.complete ? "엔딩 보기" : "다음 게임 하기";
  const map = place && (
    <Link to={paths.discover} state={{ placeId: place.id }}>
      서울 지도에서 보기
    </Link>
  );
  return (
    <div className="ga-cards">
      <h1>카드 {place ? 2 : 1}장을 받았어요</h1>
      <div className="ga-pair">
        {place && (
          <Link to={href.place(place.id)}>
            <Art name={place.name} place={game} size="lg" />
            <strong>{place.name}</strong>
            <small>장소</small>
          </Link>
        )}
        <Link to={paths.customize} state={{ tab: 1, item: game.item }}>
          <Art name={game.item} size="lg" />
          <strong>{game.item}</strong>
          <small>물건</small>
        </Link>
      </div>
      <section>
        <h2>
          {place?.game ? "숨은 명소가 열렸어요" : place ? "장소 카드를 모았어요" : "새 물건이 생겼어요"}
        </h2>
        <p>{place?.hint ?? "기지에서 포포의 방을 꾸며 보세요"}</p>
        <div>
          <Link to={paths.collection}>도감에서 보기</Link>
          <Link to={paths.customize} state={{ tab: 1, item: game.item }}>
            방에 놓기
          </Link>
        </div>
      </section>
      <footer>
        {place && !run.chapterClear && !run.complete && (
          <Link className="v-btn" to={paths.discover} state={{ placeId: place.id }}>
            서울 지도에서 보기
          </Link>
        )}
        <Link
          className={!place || run.chapterClear || run.complete ? "v-btn" : ""}
          to={destination}
          replace
        >
          {label}
        </Link>
        {(run.chapterClear || run.complete) && map}
      </footer>
    </div>
  );
}

export function ChapterClear() {
  const c = Number(useParams().chapterId);
  const { stamps, completed } = useGameStore();
  if (!chapters[c - 1]) return <Missing />;
  const won = stamps.includes(c);
  const pct = (n: number) => Math.round((n * 100) / games.length) + "%";
  return (
    <div className="ga-clear">
      <h1>{won ? "CLEAR !" : chapters[c - 1]}</h1>
      <img alt="" src={"/v8/" + (won ? "stamp" : "empty") + "-" + c + ".png"} />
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
        <div>
          <span style={{ width: pct(completed) }} />
        </div>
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
      <footer>
        <Link className="v-btn" to={won ? href.comic(String(c)) : paths.gameList} state={{ chapter: c }}>
          {won ? "다음 이야기 보기" : "게임 목록 보기"}
        </Link>
        <Link to="/my/passport">여권에서 보기</Link>
      </footer>
    </div>
  );
}

export function Comic() {
  const c = Number(useParams().chapterId);
  const { completed, next } = useGameStore();
  if (!chapters[c - 1]) return <Missing />;
  const done = completed === games.length;
  const goal = games.find((g) => g.code === next)!;
  const area = chapters[goal.chapter - 1] ?? "보너스 게임";
  const dialogue = [
    chapters[c - 1] + " 데이터 다 모았다!",
    "어? 신호가 또 잡혀.",
    done ? "이제 돌아갈 수 있어!" : c === 2 ? "저기 높은 건물들 쪽이야" : "저쪽에서 빛이 보여!",
    done
      ? "서울, 잊지 않을게!"
      : "다음은 " + area + ([0, 1, 2, 3].includes(goal.chapter) ? "이야" : "야") + ", 가자!",
  ];
  const target = done ? paths.ending : paths.exploration;
  return (
    <div className="ga-comic">
      <Link replace to={target} state={{ code: next }} className="ga-skip">
        SKIP
      </Link>
      <Link replace to={target} state={{ code: next }} className="ga-scenes">
        {dialogue.map((line, i) => (
          <section key={i}>
            <img src={"/v8/comic-" + (i + 1) + ".png"} alt="" />
            <img src={"/v8/" + ["wave", "alert", "gaze", "leap"][i] + ".svg"} alt="" />
            <p>{line}</p>
          </section>
        ))}
        <span>{done ? "탭하면 엔딩으로 이동해요" : "탭하면 " + area + " 탐사가 열려요"}</span>
      </Link>
    </div>
  );
}
