import { PlaceVisual, type Place } from "../../places";
import { chipColors, mapIcon, placeIcon } from "./mapArt";
import styles from "./PlaceMark.module.scss";

// 지도 핀과 같은 그림이다. 숨은 명소만 도트 원화로, 일반 장소는 카테고리 색과 아이콘으로 보여 준다.
export function PlaceMark({ place, className = "" }: { place: Place; className?: string }) {
  if (place.game) return <PlaceVisual place={place} className={styles.mark + " " + className} alt="" draggable={false} />;
  return <span className={styles.mark + " " + className} data-icon={placeIcon(place)} style={{ background: chipColors[place.category] }} aria-hidden="true">
    <i style={{ maskImage: `url("${mapIcon(placeIcon(place))}")` }} />
  </span>;
}
