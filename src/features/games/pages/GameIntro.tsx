import { gameSecrets, requiredStars, Thumb, useDiscoveryCopy, useTravel } from "../../places";
import type { Game } from "../data/games";
import { Star } from "../../../shared/ui/Star";
import { useLanguage } from "../../progress";
import { gameCopy } from "../data/copy";
import "./gameIntro.scss";

// 6-4 게임 시작 · 4046:139451
export function GameIntro({ game, start }: { game: Game; start: () => void }) {
  const { locked } = useTravel();
  const { t, title, tip, lang } = gameCopy(useLanguage());
  const { tr } = useDiscoveryCopy();
  const secrets = gameSecrets(game.code);
  return (
    <section className="ga-intro" lang={lang} data-node-id="4046:139451" data-chapter={game.chapter} data-stage={game.code}>
      <img src="/v8/discovery/ready.svg" alt="" />
      <h1>{title(game)}</h1>
      <p>{game.code === "1-1" ? t("runFar") : tip(game)}</p>
      {secrets.length > 0 && (
        <>
        <h2 id="ga-intro-secrets">{t("secrets")}</h2>
        <ul aria-labelledby="ga-intro-secrets">
          {secrets.map((place) => {
            const stars = requiredStars(place);
            const closed = locked(place);
            // 글 대신 자물쇠와 필요한 별 수로 알려 준다. 같은 내용을 화면 읽기용 이름에 담는다.
            const label = closed ? t("secretLocked", stars) : t("secretOpen", tr(place.name));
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
      <button type="button" onClick={start}>{t("start")}</button>
    </section>
  );
}
