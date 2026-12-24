import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { title } from "../../places";
import styles from "./MapLocationContext.module.scss";

type Props = {
  area?: string;
  overview: boolean;
  location?: "following" | "last" | "offscreen";
};

const locationText = { following: "추적 중", last: "마지막 확인", offscreen: "화면 밖" };

export function MapLocationContext({ area, overview, location }: Props) {
  const { tr } = useDiscoveryCopy();
  const region = area ? title(area) : overview ? "지도 전체" : "등록 동네 밖";
  return <div className={styles.context} role="group" aria-label={tr("지도 위치 정보")}>
    <p role="status">{tr("탐색 중")} <strong>{tr(region)}</strong></p>
    {location && <p className={styles.position} role="status">
      <LineIcon name="locate-fixed" size={14} />
      {tr("내 위치")} <strong>{tr(locationText[location])}</strong>
    </p>}
  </div>;
}
