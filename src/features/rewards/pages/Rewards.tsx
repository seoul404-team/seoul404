import { Link, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { Missing } from "../../../shared/ui/Missing";
import { Art } from "../../collection";
import { games } from "../../games";
import { findPlace, hasMapPoint, usePlaces } from "../../places";
import { useGameStore } from "../../progress";

export function Rewards() {
  usePlaces();
  const { runId } = useParams();
  const { state, next, cleared, stamps, completed, pendingChapter } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = games.find((g) => g.code === run?.code);
  if (!run?.first || !run.stars || !game || !cleared(game.code)) return <Missing />;
  const place = findPlace(game);
  const stamp = run.chapterClear && stamps.includes(game.chapter);
  const finished = completed === games.length;
  const [destination, label] = stamp
    ? [href.chapterClear(String(game.chapter)), "스탬프 받기"]
    : finished
      ? [paths.ending, "엔딩 보기"]
      : pendingChapter
        ? [href.comic(String(pendingChapter)), "다음 이야기 보기"]
        : [href.tutorial(next), "다음 게임 하기"];
  const map = place && (hasMapPoint(place.id) ? (
    <Link to={paths.discover} state={{ placeId: place.id }}>
      서울 지도에서 보기
    </Link>
  ) : (
    <a href={place.mapUrl} target="_blank" rel="noopener noreferrer">
      네이버 지도에서 보기
    </a>
  ));
  return (
    <div className="ga-cards ga-celebrate" data-node-id="3188:12987" data-chapter={game.chapter}>
      <img className="ga-celebration-heading" src="/v8/confirmed/reward-new.webp" alt="NEW!" />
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
          {place?.game
            ? "숨은 명소가 열렸어요"
            : place
              ? "장소 카드를 모았어요"
              : "새 물건이 생겼어요"}
        </h2>
        <p>{place?.hint ?? "기지에서 포포의 방을 꾸며 보세요"}</p>
        <div>
          <Link to={paths.collection}>도감에서 보기</Link>
          {map}
        </div>
      </section>
      <img className="ga-celebration-popo" src="/v8/confirmed/result-happy.webp" alt="" />
      <footer>
        <Link to={paths.customize} state={{ tab: 1, item: game.item }}>방에 놓기</Link>
        <Link className="v-btn" to={destination} replace>{label}</Link>
      </footer>
      <Confetti />
    </div>
  );
}
