import { gameSecrets, requiredStars, Thumb, useDiscoveryCopy, useTravel } from "../../places";
import type { Game } from "../data/games";
import { Star } from "../../../shared/ui/Star";
import { useGameStore } from "../../progress";
import { MoodPopo } from "../../../shared/ui/MoodPopo";
import { gameCopy } from "../data/copy";
import "./gameIntro.scss";

// 6-4 게임 시작 · 4046:139451
export function GameIntro({ game, start, exit }: { game: Game; start: () => void; exit: () => void }) {
  const { locked } = useTravel();
  const { language, color } = useGameStore().state;
  const { t, title, tip, lang, back } = gameCopy(language);
  const { tr } = useDiscoveryCopy();
  const secrets = gameSecrets(game.code);
  return (
    <section className="ga-intro" lang={lang} data-node-id="4046:139451" data-chapter={game.chapter} data-stage={game.code}>
      <button type="button" className="ga-intro-back" aria-label={back} onClick={exit}>
        <span className="v-back" aria-hidden="true" />
      </button>
      <MoodPopo className="ga-intro-popo" mood="calm" color={color} />
      <h1>{title(game)}</h1>
      <p>{tip(game)}</p>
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
      <button type="button" className="ga-intro-start" onClick={start}>{t("start")}</button>
    </section>
  );
}
