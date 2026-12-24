import { gameSecrets, requiredStars, usePlaces, useTravel } from "../../places";
import { Thumb } from "../../places/ui/PlaceRow";
import type { Game } from "../data/games";
import { gameTitle } from "../model/game";
import "./gameIntro.scss";

// 잠긴 명소의 이름 대신 보여 줄 문구. 없는 곳은 장소 힌트를 쓴다.
const teasers: Record<string, string> = {
  jamdubong: "도심이 열리는 전망대",
  ilmi: "푹 끓인 감자탕",
};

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
        <article>
          <h2>이 게임을 깨면 숨은 명소가 열려요</h2>
          {secrets.map((place) => {
            const stars = requiredStars(place);
            const closed = locked(place);
            return (
              <div key={place.id}>
                <Thumb place={place} locked={closed} />
                <div>
                  <strong>{closed ? teasers[place.id] ?? place.hint : place.name}</strong>
                  <p>{!closed ? "이미 열었어요" : stars === 1 ? "별 1개만 받아도 열려요" : `별 ${stars}개를 받으면 열려요`}</p>
                </div>
              </div>
            );
          })}
        </article>
      )}
      <button type="button" onClick={start}>시작하기</button>
    </section>
  );
}
