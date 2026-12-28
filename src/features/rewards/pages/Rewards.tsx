import "../rewards.scss";
import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Missing } from "../../../shared/ui/Missing";
import { CardArt } from "../../collection";
import { games, gameTitle } from "../../games";
import { hasHiddenMapPoint } from "../../discover";
import { findPlace, usePlaces, gameSecrets, requiredStars } from "../../places";
import { useGameStore } from "../../progress";

export function Rewards() {
  usePlaces();
  const { runId } = useParams();
  const { state: target } = useLocation();
  const { state, next, cleared, stamps, completed, pendingChapter } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = games.find((g) => g.code === run?.code);
  if (!run?.first || !run.stars || !game || !cleared(game.code)) return <Missing />;
  const place = findPlace(game);
  // 카드에 그려진 유명한 곳은 이미 열려 있을 수 있다. 배너는 이 게임으로 열린 장소를 안내한다.
  const rewards = gameSecrets(game.code);
  const earned = rewards.filter(p => requiredStars(p) <= run.stars);
  const unlocked = earned.find(p => p.id === target?.secretPin && hasHiddenMapPoint(p.id)) ?? earned[0];
  const showOnMap = !!unlocked && hasHiddenMapPoint(unlocked.id);
  const reveal = { focus: unlocked?.id, area: unlocked?.area, reveal: true };
  const destinationPlace = unlocked ?? place;
  const stamp = run.chapterClear && stamps.includes(game.chapter);
  const finished = completed === games.length;
  const nextGame = games.find((g) => g.code === next)!;
  const primary = stamp
    ? { to: href.chapterClear(String(game.chapter)), label: "스탬프 받기" }
    : finished
      ? { to: paths.ending, label: "엔딩 보기" }
      : pendingChapter
        ? { to: href.comic(String(pendingChapter)), label: "다음 이야기 보기" }
        : { to: href.tutorial(next), label: gameTitle(nextGame), sub: "다음 게임" };
  return (
    <div className="ga-cards ga-celebrate" data-node-id="4046:138211" data-chapter={game.chapter}>
      <img className="ga-celebration-heading" src="/v8/confirmed/reward-new.webp" alt="NEW!" />
      <h1>카드 {place ? 2 : 1}장을 받았어요</h1>
      <div className="ga-pair">
        {place && (
          <Link to={paths.collection} state={{ code: game.code, place: true }} aria-label={`${place.name} 장소 카드 도감에서 보기`}>
            <CardArt card={{ game, place: true }} />
            <strong>{place.name}</strong>
            <small>{place.game ? "숨은 명소" : "장소"}</small>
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
        to={showOnMap ? paths.discover : destinationPlace ? href.placeMap(destinationPlace.id) : paths.customize}
        state={showOnMap ? reveal : destinationPlace ? undefined : { tab: 1, item: game.item }}
      >
        <div>
          <h2>{unlocked ? "숨은 명소가 열렸어요!" : place ? "장소 카드를 모았어요" : "새 물건이 생겼어요"}</h2>
          <span>{destinationPlace ? "지도에서 보기" : "방에 놓기"}<LineIcon name="chevron-right" size={18} /></span>
        </div>
        <p>{unlocked?.summary ?? destinationPlace?.hint ?? "기지에서 포포의 방을 꾸며 보세요"}</p>
      </Link>
      <img className="ga-celebration-popo" src="/v8/confirmed/result-happy.webp" alt="" />
      <footer>
        <Link to={href.play(game.code)} replace>다시 플레이</Link>
        <Link to={primary.to} replace>{primary.sub && <small>{primary.sub}</small>}{primary.label}</Link>
      </footer>
      <Confetti />
    </div>
  );
}
