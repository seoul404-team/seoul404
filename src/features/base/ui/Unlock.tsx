import { useState } from "react";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { Art } from "../../collection";
import { starsPerItem } from "../../games";
import { artwork, decor, starTiers } from "../model/decor";

export function Unlock({ total, delta }: { total: number; delta: number }) {
  const [dismissed, setDismissed] = useState(false);
  const tier = Math.floor(total / starsPerItem);
  const name = decor[0][tier];
  if (tier > starTiers || dismissed || !name || !tier || total - delta >= tier * starsPerItem) return null;
  const last = name.charCodeAt(name.length - 1);
  const particle = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 ? "이" : "가";
  const close = () => setDismissed(true);
  return (
    <Dialog label="아이템 열림" kind="unlock" close={close}>
      {tier < 4 ? <Art name={name} /> : <img alt={name} src={artwork(name)} width={96} style={{imageRendering:"pixelated"}} />}
      <h2>
        {name}{particle} 열렸어요!
      </h2>
      <p>
        별 {total}개를 모았어요{tier < starTiers && " · 다음은 ★ " + (tier + 1) * starsPerItem}
      </p>
      <Link className="v-btn" onClick={close} to={paths.customize} state={{ tab: 0, item: name }}>
        바로 입히기
      </Link>
      <button className="v-btn soft" onClick={close}>
        나중에
      </button>
    </Dialog>
  );
}
