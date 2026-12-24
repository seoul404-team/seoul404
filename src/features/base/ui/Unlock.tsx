import { useState } from "react";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { Art } from "../../collection";
import { starsPerItem } from "../../games";
import { decor } from "../model/decor";

export function Unlock({ total, delta }: { total: number; delta: number }) {
  const [dismissed, setDismissed] = useState(false);
  const tier = Math.floor(total / starsPerItem);
  const name = decor[0][tier];
  if (dismissed || !name || !tier || total - delta >= tier * starsPerItem) return null;
  const close = () => setDismissed(true);
  return (
    <Dialog label="아이템 열림" kind="unlock" close={close}>
      <Art name={name} />
      <h2>
        {name}
        {tier === 1 ? "가" : "이"} 열렸어요!
      </h2>
      <p>
        별 {total}개를 모았어요{tier < 3 && " · 다음은 ★ " + (tier + 1) * starsPerItem}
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
