import { districtTheme } from "../../../shared/assets/districts";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { title } from "../model/place";
import styles from "./AreaButton.module.scss";

// 고른 동네 이름을 보여 주고, 누르면 동네 선택 시트를 연다.
export function AreaButton({ picked, open }: { picked: string[]; open: () => void }) {
  const { tr, fill } = useDiscoveryCopy();
  const names = picked.map(area => tr(title(area)));
  return <button type="button" className={styles.area} data-picked={!!names.length} style={districtTheme(picked.length === 1 ? picked[0] : undefined)} aria-haspopup="dialog" onClick={open}>
    <LineIcon name="map-pin" size={16} />
    {!names.length ? tr("동네") : names.length < 3 ? names.join("·") : fill("{} 외 {}곳", names[0]).replace("{}", String(names.length - 1))}
    <LineIcon name="chevron-down" size={16} />
  </button>;
}
