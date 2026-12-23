import { gameSecrets, requiredStars, usePlaces, useTravel } from "../../places";
import { Thumb } from "../../places/ui/PlaceRow";
import type { Game } from "../data/games";
import "./secretIntro.scss";

export function SecretIntro({ game, start }: { game: Game; start: () => void }) {
  usePlaces();
  const { locked } = useTravel();
  const secrets = gameSecrets(game.code);
  return (
    <section className="ga-secret-start" data-node-id="3916:27876">
      <header aria-hidden="true"><b>{game.code} {game.name}</b><span>♥ ♥ ♡</span></header>
      <img src="/v8/discovery/ready.svg" alt="" />
      <h1>{game.code} {game.name}</h1>
      <p>멀리 달릴수록 별을 많이 받아요</p>
      <article>
        <h2>이 게임에 숨은 명소가 {secrets.length}곳 있어요</h2>
        {secrets.map(p => {
          const stars = requiredStars(p);
          return <div key={p.id}>
            <Thumb place={p} locked={locked(p)} />
            <div>
              <strong>{!locked(p) ? p.name : p.id === "jamdubong" ? "도심이 열리는 전망대" : "푹 끓인 감자탕"}</strong>
              <p><span aria-hidden="true">{"★".repeat(stars)}{"☆".repeat(3-stars)}</span>
                {locked(p) ? "별 " + stars + "개를 받으면 열려요" : "이미 열었어요"}
              </p>
            </div>
          </div>;
        })}
      </article>
      <button onClick={start}>시작하기</button>
    </section>
  );
}
