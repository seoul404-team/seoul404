import { gameSecrets, requiredStars, usePlaces, useTravel } from "../../places";
import { Thumb } from "../../places/ui/PlaceRow";
import type { Game } from "../data/games";
import { Star } from "../../../shared/ui/Star";
import { gameTitle } from "../model/game";
import "./gameIntro.scss";

// 6-4 게임 시작 · 4046:139451
export function GameIntro({ game, start }: { game: Game; start: () => void }) {
  usePlaces();
  const { locked } = useTravel();
  const secrets = gameSecrets(game.code);
  return (
    <section className="ga-intro" data-node-id="4046:139451" data-chapter={game.chapter} data-stage={game.code}>
      <img src="/v8/discovery/ready.svg" alt="" />
      <h1>{gameTitle(game)}</h1>
      <p>{game.code === "1-1" ? "멀리 달릴수록 별을 많이 받아요" : game.tip}</p>
      {secrets.length > 0 && (
        <>
        <h2 id="ga-intro-secrets">이 게임을 깨면 숨은 명소가 열려요</h2>
        <ul aria-labelledby="ga-intro-secrets">
          {secrets.map((place) => {
            const stars = requiredStars(place);
            const closed = locked(place);
            // 글 대신 자물쇠와 필요한 별 수로 알려 준다. 같은 내용을 화면 읽기용 이름에 담는다.
            const label = closed ? `잠긴 명소, 별 ${stars}개를 받으면 열려요` : `${place.name}, 이미 열었어요`;
            return (
              <li key={place.id} role="img" aria-label={label} data-locked={closed || undefined}>
                <Thumb place={place} locked={closed} />
                {closed && <img className="ga-intro-lock" src="/v8/confirmed/result-lock.webp" alt="" />}
                <span>{Array.from({ length: stars }, (_, i) => <Star key={i} size={22} />)}</span>
              </li>
            );
          })}
        </ul>
        </>
      )}
      <button type="button" onClick={start}>시작하기</button>
    </section>
  );
}
