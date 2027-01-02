import { bookCopy } from "../data/copy";
import { Link } from "react-router";
import { discoveryCopy } from "../../../shared/i18n/discovery";
import { href, paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { requiredStars, unlock, usePlaces } from "../../places";
import { useGameStore } from "../../progress";
import { isEarned, kind, placeOf, region, title, type Card } from "../model/cards";
import { CardArt } from "./CardArt";

export function CardDialog({ card, close }: { card: Card; close: () => void }) {
  usePlaces();
  const { state, cleared, canPlay } = useGameStore();
  const { t, local, note } = bookCopy(state.language);
  const { game } = card;
  const gameName = `${game.code} ${local(game.name)}`;
  const { tr, unlockText } = discoveryCopy(state.language);
  const dest = placeOf(card);
  const spot = card.spot ? dest : undefined;
  if (!isEarned(card, cleared))
    return (
      <Dialog closeLabel={t("close")} close={close} label={t("lockedCard")}>
        <div className="rm-locked" data-node-id="3188:13658">
          <CardArt card={card} locked />
          <h2>{t("lockedTitle")}</h2>
          <p>
            {local(region(game))} · {spot ? `${local(kind(card))} ${t("card")}` : t(game.place ? "pair" : "single")}
            <br />
            {spot ? unlockText(unlock(spot), game.code, requiredStars(spot)) : t("unlock", gameName)}
          </p>
          <Link className="v-btn" to={paths.exploration} state={{ code: game.code }}>
            {canPlay(game.code) ? t("go") : t("how")}
          </Link>
          <small>{t("hint")} · {spot ? tr(spot.hint) : note(game.code, dest?.hint || game.tip, true)}</small>
        </div>
      </Dialog>
    );
  const hotteok = game.code === "2-1";
  return (
    <Dialog closeLabel={t("close")} close={close} label={local(title(card))}>
      <div className="rm-item" data-node-id="3188:13333">
        <h2>{local(title(card))}</h2>
        <p>{local(region(game))} · {t("got", gameName)}</p>
        <div className="rm-story">
          <CardArt card={card} />
          <div>
            {hotteok
              ? t("cushion")
              : t("item", local(region(game)))}
            <div className="rm-card-tip">
              <b aria-hidden="true">!</b>
              <span>{t("tip")} · {hotteok ? t("cash") : note(game.code, dest?.tip ?? game.tip)}</span>
            </div>
          </div>
        </div>
        <div className="rm-buttons">
          {dest && <Link to={href.place(dest.id)} className="v-btn soft">{t("placeLink")}</Link>}
          <Link to={paths.customize} state={{ tab: 1, item: game.item }} className="v-btn">{t("room")}</Link>
        </div>
      </div>
    </Dialog>
  );
}
