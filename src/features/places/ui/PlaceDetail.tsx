import { useState, type ReactNode } from "react";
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

// 위치 지도 → 이름 → 사진 → 정보 → 포포의 팁 순서로 읽는다.
export function PlaceDetail({ place, children }: { place: Place; children?: ReactNode }) {
  const { tr, fill, lang, hoursText, back: backText } = useDiscoveryCopy();
  const { directions, price, tip } = usePlaceProse(place);
  const { state } = useGameStore();
  const { back } = useTravel();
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
      <div className={styles.scroll}>
        <div className={styles.map}><PlaceMap key={place.id} place={place} overlap={24} /></div>
        <div className={styles.body}>
          <h1>{tr(place.name)}</h1>
          {place.summary && <p className={styles.lead}>{tr(place.summary)}</p>}
          <HorizontalScroll className={styles.photos} role="region" aria-label={tr("장소 사진")}>
            <button type="button" aria-haspopup="dialog" aria-label={tr("사진 크게 보기")} onClick={() => setPhoto(0)}>
              <PlacePhoto placeId={place.id} alt={fill("{} 사진", tr(place.name))} draggable={false} />
            </button>
            <GalleryImages place={place} inline open={setPhoto} />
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
      </div>
      <nav className={styles.top}>
        <button type="button" aria-label={backText} onClick={back}><LineIcon name="chevron-left" /></button>
      </nav>
      <MapActions key={place.id} place={place} />
      {photo !== undefined && <PhotoViewer place={place} start={photo} close={() => setPhoto(undefined)} />}
    </article>
  );
}
