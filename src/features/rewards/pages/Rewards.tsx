import "../rewards.scss";
import { useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { NewBadge } from "../../../shared/ui/NewBadge";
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
  const { store, played } = useRewardProgress();
  const { state, cleared, stamps, pendingChapter, openAll } = store;
  const run = state.runs.find((r) => r.id === runId);
  const game = gameByCode(run?.code);
  const { moving, step, skip } = useCardDeal();
  const [skipped, setSkipped] = useState(false);
  const eligible = run && run.stars > 0 && (run.first || openAll);
  useSounds(moving && state.sound && eligible ? (skipped ? skipCardSounds : cardSounds) : undefined);
  if (!eligible || !game || !cleared(game.code)) return <Missing />;
  const { t, title, local, lang } = gameCopy(state.language);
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
  const stamp = (run.chapterClear || openAll) && stamps.includes(game.chapter);
  const finished = played.completed === games.length;
  const next = played.nextAfter(game.code);
  const nextGame = gameByCode(next)!;
  const primary: { to: string; label: string; next?: boolean } = stamp
    ? { to: href.chapterClear(String(game.chapter)), label: t(run.chapterClear ? "getStamp" : "viewStamp") }
    : finished
      ? { to: paths.ending, label: t("ending") }
      : pendingChapter
        ? { to: href.comic(String(pendingChapter)), label: t("story") }
        : { to: href.tutorial(next), label: title(nextGame), next: true };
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
        state={showOnMap ? reveal : destinationPlace ? mapFocus(destinationPlace) : { tab: 1, item: game.item }}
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
      <footer className={openAll ? "ga-free-actions" : undefined}>
        <Link to={href.play(game.code)} state={{ discoveryOrigin: target?.discoveryOrigin, secretPin: target?.secretPin }} replace>{t("replay")}</Link>
        <Link to={primary.to} state={{ discoveryOrigin: target?.discoveryOrigin, stamped: stamp, previewRun: openAll ? run.id : undefined }} replace aria-label={primary.next ? t("nextGame", primary.label) : undefined}>
          {primary.next ? <span className="ga-next">{primary.label}</span> : primary.label}
          {stamp && run.chapterClear && <NewBadge className="ga-stamp-new" />}
        </Link>
        {openAll && (
          <Link to={finished ? paths.ending : href.tutorial(next)} state={{ discoveryOrigin: target?.discoveryOrigin }} replace>
            {finished ? t("ending") : <span className="ga-next">{t("nextGame", title(nextGame))}</span>}
          </Link>
        )}
      </footer>
      {step !== "deal" && <Confetti />}
    </div>
  );
}
