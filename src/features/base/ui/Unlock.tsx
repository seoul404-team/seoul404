import { useState } from "react";
import { Link } from "react-router";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { Art } from "../../collection";
import { gameCopy, starsPerItem } from "../../games";
import { useLanguage } from "../../progress";
import { baseCopy } from "../data/copy";
import { artwork, decor, starTiers } from "../model/decor";

export function Unlock({ total, delta }: { total: number; delta: number }) {
  const { origin, onReturnLink } = useDiscoveryHistory();
  const editing = origin?.path === paths.customize;
  const language = useLanguage();
  const { t, lang } = gameCopy(language);
  const [dismissed, setDismissed] = useState(false);
  const tier = Math.floor(total / starsPerItem);
  const name = decor[0][tier];
  if (tier > starTiers || dismissed || !name || !tier || total - delta >= tier * starsPerItem) return null;
  const shown = baseCopy(language).label(name);
  const last = shown.charCodeAt(shown.length - 1);
  const particle = lang !== "ko" ? "" : last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 ? "이" : "가";
  const close = () => setDismissed(true);
  return (
    <Dialog label={t("itemLabel")} kind="unlock" close={close}>
      {tier < 4 ? <Art name={name} /> : <img alt={shown} src={artwork(name)} width={96} style={{imageRendering:"pixelated"}} />}
      <h2 lang={lang}>
        {t("itemOpen", shown + particle)}
      </h2>
      <p lang={lang}>
        {t("itemStars", total)}{tier < starTiers && " · " + t("itemNext", (tier + 1) * starsPerItem)}
      </p>
      <button className="v-btn" onClick={close}>
        {t("keepItem")}
      </button>
      <Link className="v-btn soft" onClick={editing ? onReturnLink : close} to={paths.customize} state={{ tab: 0, item: name }}>
        {t(editing ? "backToRoom" : "wear")}
      </Link>
    </Dialog>
  );
}
