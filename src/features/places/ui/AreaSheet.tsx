import { useState } from "react";
import { popoTheme } from "../../../shared/assets/popo";
import { Dialog } from "../../../shared/ui/Dialog";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { useGameStore } from "../../progress";
import { areas } from "../data/catalog";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { title } from "../model/place";
import styles from "./AreaSheet.module.scss";

// 여러 동네를 함께 고른다. 아무 동네도 고르지 않으면 서울 전체다.
export function AreaSheet({ selected, count, apply, close }: {
  selected: string[];
  count: (area: string) => number;
  apply: (areas: string[]) => void;
  close: () => void;
}) {
  const { tr, fill, lang } = useDiscoveryCopy();
  const { color } = useGameStore().state;
  const [picked, setPicked] = useState(selected);
  const total = (list: string[]) => list.reduce((sum, area) => sum + count(area), 0);
  const row = (key: string, name: string, checked: boolean, change: () => void) =>
    <label key={key}>
      <input type="checkbox" checked={checked} onChange={change} />
      <LineIcon name="map-pin" size={16} />
      <span>{name}</span>
      <i aria-hidden="true">{checked && <LineIcon name="check" />}</i>
    </label>;
  return (
    <Dialog label={tr("동네 선택")} closeLabel={tr("닫기")} close={close}>
      <div lang={lang} className={styles.sheet} style={popoTheme(color)}>
        <h2>{tr("동네 선택")}</h2>
        <p>{tr("여러 동네를 함께 고를 수 있어요")}</p>
        <div className={styles.list}>
        {row("all", tr("서울 전체"), !picked.length, () => setPicked([]))}
        {areas.map(area => row(area, tr(title(area)), picked.includes(area), () =>
          setPicked(areas.filter(a => a === area ? !picked.includes(a) : picked.includes(a)))))}
        </div>
        <button type="button" className="v-btn" onClick={() => {
          apply(picked.length === areas.length ? [] : picked);
          close();
        }}>{fill("{}곳 보기", total(picked.length ? picked : areas))}</button>
      </div>
    </Dialog>
  );
}
