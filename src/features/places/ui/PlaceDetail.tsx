import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { PlaceMap } from "../../discover";
import { guides } from "../../discover/data/guides";
import { guideCopy } from "../../discover/data/guideCopy";
import { useGameStore } from "../../progress";
import type { Place } from "../data/catalog";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { proseLang, usePlaceProse } from "../hooks/usePlaceProse";
import { useTravel } from "../hooks/useTravel";
import { GalleryImages } from "./GalleryImages";
import { MapActions } from "./MapActions";
import { PhotoViewer } from "./PhotoViewer";
import { PlacePhoto } from "./PlacePhoto";
import styles from "./PlaceDetail.module.scss";

// 로컬 개발 화면에는 사진 서버가 없을 수 있어 사진이 놓일 자리를 대신 보여 준다. 배포본에는 들어가지 않는다.
const photoSlots = import.meta.env.MODE === "development" ? ["대표 사진", "추가 사진 1", "추가 사진 2"] : [];

// 내용 높이만큼 올라온 시트가 지도를 얼마나 덮는지 잰다.
function useSheetHeight(placeId: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const sheet = ref.current;
    if (!sheet) return;
    const measure = () => setHeight(sheet.offsetHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    return () => observer.disconnect();
    // 장소가 바뀌면 시트를 새로 그리므로 다시 잰다.
  }, [placeId]);
  return { ref, height };
}

// 위치 지도 위로 이름 → 사진 → 정보 → 포포의 팁을 담은 시트가 한 번에 올라온다.
export function PlaceDetail({ place, children }: { place: Place; children?: ReactNode }) {
  const { tr, fill, lang, hoursText, back: backText } = useDiscoveryCopy();
  const { directions, price, tip } = usePlaceProse(place);
  const { state } = useGameStore();
  const { back } = useTravel();
  const sheet = useSheetHeight(place.id);
  const [photo, setPhoto] = useState<number>();
  const { tr: guideText } = guideCopy(state.language);
  const guide = place.guide && guides.find(g => g.id === place.guide);
  const facts = [
    ["영업시간", place.hours && hoursText(place.hours)],
    ["대표 가격", price],
    ["가는 법", directions],
  ] as const;
  return (
    <article lang={lang} className={styles.page} data-place-detail>
      <div className={styles.map}><PlaceMap key={place.id} place={place} overlap={sheet.height} /></div>
      <div key={place.id} ref={sheet.ref} className={styles.sheet}>
        <div className={styles.body}>
          <h1>{tr(place.name)}</h1>
          {place.summary && <p className={styles.lead}>{tr(place.summary)}</p>}
          <HorizontalScroll className={styles.photos} role="region" aria-label={tr("장소 사진")}>
            <button type="button" aria-haspopup="dialog" aria-label={tr("사진 크게 보기")} onClick={() => setPhoto(0)}>
              <PlacePhoto placeId={place.id} alt={fill("{} 사진", tr(place.name))} draggable={false} pending={<span />} />
            </button>
            <GalleryImages place={place} inline open={setPhoto} />
            {photoSlots.map(slot => <span key={slot} className={styles.slot} aria-hidden="true">{slot}</span>)}
          </HorizontalScroll>
          <dl>
            {facts.map(([label, value]) => value ? (
              <div key={label}>
                <dt>{tr(label)}</dt>
                <dd lang={proseLang(value)}>{value.split(" / ").map(line => <span key={line}>{line}</span>)}</dd>
              </div>
            ) : null)}
          </dl>
          {guide && <Link className={styles.guide} to={href.guide(guide.id)}>
            {guideText(guide.title)} <LineIcon name="chevron-right" size={16} />
          </Link>}
          {children}
          {tip && <div className={styles.tip}>
            <img src="/v8/confirmed/guide-professor.webp" width="48" height="48" alt="" />
            <div><h2>{guideText("포포의 팁")}</h2><p lang={proseLang(tip)}>{tip}</p></div>
          </div>}
        </div>
        <MapActions place={place} />
      </div>
      <nav className={styles.top}>
        <button type="button" aria-label={backText} onClick={back}><LineIcon name="chevron-left" /></button>
      </nav>
      {photo !== undefined && <PhotoViewer place={place} start={photo} close={() => setPhoto(undefined)} />}
    </article>
  );
}
