import "../rewards.scss";
import { Link, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Missing } from "../../../shared/ui/Missing";
import { CardArt } from "../../collection";
import { games } from "../../games";
import { findPlace, usePlaces } from "../../places";
import { useGameStore } from "../../progress";

export function Rewards() {
  const places = usePlaces();
  const { runId } = useParams();
  const { state, next, cleared, stamps, completed, pendingChapter } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = games.find((g) => g.code === run?.code);
  if (!run?.first || !run.stars || !game || !cleared(game.code)) return <Missing />;
  const place = findPlace(game);
  // 카드에 그려진 유명한 곳은 이미 열려 있을 수 있다. 배너는 이 게임으로 열린 장소를 안내한다.
  const unlocked = place?.game === game.code ? place : places.find((p) => p.game === game.code);
  const destinationPlace = unlocked ?? place;
  const stamp = run.chapterClear && stamps.includes(game.chapter);
  const finished = completed === games.length;
  const destination = stamp
    ? href.chapterClear(String(game.chapter))
    : finished
      ? paths.ending
      : pendingChapter
        ? href.comic(String(pendingChapter))
        : href.tutorial(next);
  return (
    <div className="ga-cards ga-celebrate" data-node-id="3188:12987" data-chapter={game.chapter}>
      <img className="ga-celebration-heading" src="/v8/confirmed/reward-new.webp" alt="NEW!" />
      <h1>카드 {place ? 2 : 1}장을 받았어요</h1>
      <div className="ga-pair">
        {place && (
          <Link to={paths.collection} state={{ code: game.code, place: true }} aria-label={`${place.name} 장소 카드 도감에서 보기`}>
            <CardArt card={{ game, place: true }} />
            <strong>{place.name}</strong>
            <small>장소</small>
          </Link>
        )}
        <Link to={paths.collection} state={{ code: game.code, place: false }} aria-label={`${game.item} 물건 카드 도감에서 보기`}>
          <CardArt card={{ game, place: false }} />
          <strong>{game.item}</strong>
          <small>물건</small>
        </Link>
      </div>
      <Link
        className="ga-reward-info"
        to={destinationPlace ? paths.discover : paths.customize}
        state={destinationPlace ? { placeId: destinationPlace.id } : { tab: 1, item: game.item }}
      >
        <div>
          <h2>{unlocked ? "숨은 명소가 열렸어요!" : place ? "장소 카드를 모았어요" : "새 물건이 생겼어요"}</h2>
          <p>{destinationPlace?.hint ?? "기지에서 포포의 방을 꾸며 보세요"}</p>
        </div>
        <LineIcon name="chevron-right" size={18} />
      </Link>
      <img className="ga-celebration-popo" src="/v8/confirmed/result-happy.webp" alt="" />
      <footer>
        <Link to={paths.customize} state={{ tab: 1, item: game.item }}>방에 놓기</Link>
        <Link to={destination} replace>{destination === paths.ending ? "엔딩 보기" : "다음으로"}</Link>
      </footer>
      <Confetti />
    </div>
  );
}
