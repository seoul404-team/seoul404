import "../rewards.scss";
import { useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { Confetti } from "../../../shared/ui/Confetti";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Missing } from "../../../shared/ui/Missing";
import { CardArt } from "../../collection";
import { DotTitle, gameByCode, gameCopy, games } from "../../games";
import { hasHiddenMapPoint } from "../../discover";
import { findPlace, mapFocus, usePlaces, gameSecrets, requiredStars, useDiscoveryCopy } from "../../places";
import { useRewardProgress } from "../hooks/useRewardProgress";
import { popoColors, popoSheet } from "../../../shared/assets/popo";
import { cardSounds, skipCardSounds } from "../data/sounds";
import { deal, useCardDeal } from "../hooks/useCardDeal";
import { useSounds } from "../../../shared/audio/useSounds";

export function Rewards() {
  usePlaces();
  const { tr } = useDiscoveryCopy();
  const { runId } = useParams();
  const navigate = useNavigate();
  const placeCard = useRef<HTMLAnchorElement>(null);
  const { state: target } = useLocation();
  const { origin, onReturnLink } = useDiscoveryHistory();
  const { store, played } = useRewardProgress();
  const { state, cleared, openAll } = store;
  const run = state.runs.find((r) => r.id === runId);
  const game = gameByCode(run?.code);
  const { moving, step, skip } = useCardDeal();
  const [skipped, setSkipped] = useState(false);
  const eligible = run && run.stars > 0 && (run.first || openAll);
  useSounds(moving && state.sound && eligible ? (skipped ? skipCardSounds : cardSounds) : undefined);
  if (!eligible || !game || !cleared(game.code)) return <Missing />;
  const { t, title, local, area: areaName, lang } = gameCopy(state.language);
  const item = local(game.item);
  const place = findPlace(game);
  const placeName = place && tr(place.name);
  // 배너는 받은 장소 카드와 같은 곳을 안내한다. 그곳이 아직 잠겨 있으면 이 게임으로 열린 다른 곳을 안내한다.
  const rewards = gameSecrets(game.code);
  const earned = rewards.filter(p => requiredStars(p) <= run.stars);
  const unlocked = earned.find(p => p.id === target?.secretPin && hasHiddenMapPoint(p.id)) ?? earned.find(p => p.id === place?.id) ?? earned[0];
  const showOnMap = !!unlocked && hasHiddenMapPoint(unlocked.id);
  const reveal = { focus: unlocked?.id, area: unlocked?.area, reveal: true };
  const destinationPlace = unlocked ?? place;
  // 만화는 챕터가 끝날 때만 나온다. 자유 모드는 각 챕터의 마지막 번호를, 탐사 모드는 챕터를 모두 깬 판을 끝으로 본다.
  const chapterEnd = openAll ? games.filter((g) => g.chapter === game.chapter).at(-1) === game : run.chapterClear;
  const ending = played.completed === games.length || (openAll && game === games.at(-1));
  const nextGame = gameByCode(played.nextAfter(game.code))!;
  const atBase = { tab: 1, item: game.item, earned: game.code, fresh: run.first, run: run.id };
  const primary: { to: string; label: string; next?: boolean } = ending
    ? { to: paths.recovery, label: t("restoreSeoul") }
    : chapterEnd
      ? { to: href.comic(String(game.chapter)), label: t("nextChapter", areaName(nextGame.chapter)), next: true }
      : { to: href.tutorial(nextGame.code), label: t("nextGame", title(nextGame)), next: true };
  // 뒷면과 뒤집힐 때 튀는 조각. 움직임이 끝나면 치운다.
  // 몸과 같은 색 위에서는 포포가 묻힌다. 검정과 라임은 서로 뒤집고, 나머지는 연한 색을 깐다.
  const ground = ["검정", "라임"].includes(popoColors[state.color]?.name ?? "검정") ? "var(--popo-mark)" : "var(--popo-soft)";
  const cover = step !== "done" && (
    <>
      <i className="ga-back-face" aria-hidden="true"><i style={{ backgroundImage: `url("${popoSheet(state.color)}")` }} /></i>
      <i className="ga-spark" aria-hidden="true" />
    </>
  );
  return (
    <div
      className="ga-cards ga-celebrate"
      lang={lang}
      data-node-id="4046:138211"
      data-chapter={game.chapter}
      data-step={step}
      style={{ "--flip": deal.flip + "s", "--ground": ground } as CSSProperties}
      onClickCapture={step === "deal" ? (event) => {
        // 카드가 다 나오기 전에 누르면 건너뛰기만 한다.
        event.preventDefault();
        event.stopPropagation();
        setSkipped(true);
        skip();
      } : undefined}
    >
      <DotTitle key={step === "deal" ? "wait" : "show"} className="ga-new" word={run.first ? "NEW!" : "CLEAR!"} />
      <h1>{t(run.first ? "gotCards" : "rewardCards", place ? 2 : 1)}</h1>
      <div className="ga-pair">
        {place && (
          <Link ref={placeCard} to={paths.collection} state={{ code: game.code, place: true }} aria-label={t("placeCard", placeName!)}>
            <CardArt card={{ game, place: true }} />
            <strong>{placeName}</strong>
            <i className="ga-shine" aria-hidden="true" />
            {cover}
          </Link>
        )}
        <Link to={paths.collection} state={{ code: game.code, place: false }} aria-label={t("itemCard", item)}>
          <CardArt card={{ game, place: false }} />
          <strong>{item}</strong>
          <i className="ga-shine" aria-hidden="true" />
          {cover}
        </Link>
      </div>
      <Link
        className="ga-reward-info"
        to={destinationPlace ? paths.discover : paths.customize}
        state={showOnMap ? reveal : destinationPlace ? mapFocus(destinationPlace) : atBase}
        onClick={showOnMap && unlocked.id === place?.id ? event => {
          // 받은 카드가 있던 자리에서 지도로 이어서 들어간다.
          const box = placeCard.current?.getBoundingClientRect();
          if (!box?.width || event.metaKey || event.ctrlKey) return;
          event.preventDefault();
          navigate(paths.discover, { state: { ...reveal, from: [box.left, box.top, box.width] } });
        } : undefined}
      >
        {unlocked && !openAll ? t("secretFound") : destinationPlace ? t("onMap") : t("putInRoom")}
        <LineIcon name="chevron-right" size={16} />
      </Link>
      <footer>
        <Link to={primary.to} state={{ discoveryOrigin: target?.discoveryOrigin, endingRun: ending ? run.id : undefined }} replace>
          {primary.next ? <span className="ga-next">{primary.label}</span> : primary.label}
        </Link>
        <Link to={origin?.path ?? paths.exploration} state={{ code: game.code }} replace onClick={onReturnLink}>{t("exit")}</Link>
        <Link to={paths.customize} state={atBase}>{t("checkAtBase")}</Link>
      </footer>
      {step !== "deal" && <Confetti />}
    </div>
  );
}
