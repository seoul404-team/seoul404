import "../rewards.scss";
import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Missing } from "../../../shared/ui/Missing";
import { CardArt } from "../../collection";
import { DotTitle, gameByCode, gameCopy, games } from "../../games";
import { hasHiddenMapPoint } from "../../discover";
import { findPlace, mapFocus, usePlaces, gameSecrets, requiredStars, useDiscoveryCopy } from "../../places";
import { useGameStore } from "../../progress";

export function Rewards() {
  usePlaces();
  const { tr } = useDiscoveryCopy();
  const { runId } = useParams();
  const { state: target } = useLocation();
  const { state, nextAfter, cleared, stamps, completed, pendingChapter } = useGameStore();
  const run = state.runs.find((r) => r.id === runId);
  const game = gameByCode(run?.code);
  if (!run?.first || !run.stars || !game || !cleared(game.code)) return <Missing />;
  const { t, title, local, lang } = gameCopy(state.language);
  const item = local(game.item);
  const place = findPlace(game);
  const placeName = place && tr(place.name);
  // 카드에 그려진 유명한 곳은 이미 열려 있을 수 있다. 배너는 이 게임으로 열린 장소를 안내한다.
  const rewards = gameSecrets(game.code);
  const earned = rewards.filter(p => requiredStars(p) <= run.stars);
  const unlocked = earned.find(p => p.id === target?.secretPin && hasHiddenMapPoint(p.id)) ?? earned[0];
  const showOnMap = !!unlocked && hasHiddenMapPoint(unlocked.id);
  const reveal = { focus: unlocked?.id, area: unlocked?.area, reveal: true };
  const destinationPlace = unlocked ?? place;
  const stamp = run.chapterClear && stamps.includes(game.chapter);
  const finished = completed === games.length;
  const next = nextAfter(game.code);
  const nextGame = gameByCode(next)!;
  const primary: { to: string; label: string; next?: boolean } = stamp
    ? { to: href.chapterClear(String(game.chapter)), label: t("getStamp") }
    : finished
      ? { to: paths.ending, label: t("ending") }
      : pendingChapter
        ? { to: href.comic(String(pendingChapter)), label: t("story") }
        : { to: href.tutorial(next), label: title(nextGame), next: true };
  return (
    <div className="ga-cards ga-celebrate" lang={lang} data-node-id="4046:138211" data-chapter={game.chapter}>
      <DotTitle className="ga-new" word="NEW!" />
      <h1>{t("gotCards", place ? 2 : 1)}</h1>
      <div className="ga-pair">
        {place && (
          <Link to={paths.collection} state={{ code: game.code, place: true }} aria-label={t("placeCard", placeName!)}>
            <CardArt card={{ game, place: true }} />
            <strong>{placeName}</strong>
          </Link>
        )}
        <Link to={paths.collection} state={{ code: game.code, place: false }} aria-label={t("itemCard", item)}>
          <CardArt card={{ game, place: false }} />
          <strong>{item}</strong>
        </Link>
      </div>
      <Link
        className="ga-reward-info"
        to={destinationPlace ? paths.discover : paths.customize}
        state={showOnMap ? reveal : destinationPlace ? mapFocus(destinationPlace) : { tab: 1, item: game.item }}
      >
        {unlocked ? t("secretFound") : place ? t("onMap") : t("putInRoom")}
        <LineIcon name="chevron-right" size={16} />
      </Link>
      <footer>
        <Link to={href.play(game.code)} state={{ discoveryOrigin: target?.discoveryOrigin, secretPin: target?.secretPin }} replace>{t("replay")}</Link>
        <Link to={primary.to} state={{ discoveryOrigin: target?.discoveryOrigin }} replace aria-label={primary.next ? t("nextGame", primary.label) : undefined}>
          {primary.next ? <span className="ga-next">{primary.label}</span> : primary.label}
        </Link>
      </footer>
      <Confetti />
    </div>
  );
}
