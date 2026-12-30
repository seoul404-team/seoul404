import { useState } from "react";
import { Link, useLocation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Missing } from "../../../shared/ui/Missing";
import { areas, places, type Place } from "../data/catalog";
import { hiddenTitles } from "../data/hiddenTitles";
import { previewIntent } from "../data/photoIntent";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useTravel } from "../hooks/useTravel";
import { title, unlock } from "../model/place";
import { PlacePhoto } from "./PlacePhoto";
import { CardPhoto, PlaceTile } from "./PlaceTile";
import { Thumb } from "./Thumb";
import styles from "./District.module.scss";

const covers: Record<string, string> = {
  namsan: "tower", mangwon: "market", gangnam: "starfield", seongsu: "forest", euljiro: "euljiro-27",
};
const hiddenOrder = ["ilmi", "jinsoa", "jamdubong", "dasan", "cliff", "lp"];

export type DistrictCourse = { id: string; name: string; count: number; cover?: Place };

export function District({ area, course }: { area: string; course?: DistrictCourse }) {
  const { tr, fill, lang, unlockText, back: backText } = useDiscoveryCopy();
  const { locked, countOpen, back } = useTravel();
  const { key } = useLocation();
  const { next: discoveryOrigin } = useDiscoveryHistory();
  const [scrolled, setScrolled] = useState(false);
  if (!areas.includes(area)) return <Missing />;
  const district = places.filter(p => p.area === area);
  const famous = district.filter(p => !p.game);
  const hidden = district.filter(p => p.game);
  if (area === "namsan") hidden.sort((a, b) => hiddenOrder.indexOf(a.id) - hiddenOrder.indexOf(b.id));
  return (
    <article lang={lang} className={"tv-district " + styles.page}>
      <nav className={styles.bar} data-scrolled={scrolled || undefined}>
        <button type="button" aria-label={backText} onClick={back}><LineIcon name="chevron-left" /></button>
        {scrolled && <span aria-hidden="true">{tr(title(area))}</span>}
      </nav>
      <div className={styles.scroll} data-restore-scroll="district" key={area}
        onScroll={event => { if (event.target === event.currentTarget) setScrolled(event.currentTarget.scrollTop > 240); }}>
        <header className={styles.hero}>
          <PlacePhoto placeId={covers[area]} alt="" photoOnly />
          <div>
            <h1>{tr(title(area))}</h1>
            <p>{tr("열린 곳")} {countOpen(district)} / {district.length}</p>
          </div>
        </header>
        <div className={styles.panel}>
          {course && <Link className={styles.course} to={href.course(course.id)}>
            {course.cover && <CardPhoto place={course.cover} className={styles.thumb} photoOnly />}
            <span><strong>{tr(course.name)}</strong><small>{fill("{}곳을 걸어서 돌아봐요", course.count)}</small></span>
            <LineIcon name="chevron-right" size={16} />
          </Link>}
          <section>
            <div className={styles.head}>
              <h2>{tr("유명한 곳")} {famous.length}</h2>
              <Link to={href.districtPlaces(area)}>{tr("전체 보기")}<LineIcon name="chevron-right" size={16} /></Link>
            </div>
            <HorizontalScroll className={styles.strip} data-restore-scroll="gallery">
              {famous.map(p => <PlaceTile key={p.id} place={p} photoOnly />)}
            </HorizontalScroll>
          </section>
          <section className={styles.secret}>
            <h2>{tr("숨은 명소")} {hidden.length}</h2>
            <p>{tr("게임을 깨면 열려요")}</p>
            {hidden.map(p => {
              const closed = locked(p);
              return <Link key={p.id} className={styles.row} to={href.place(p.id)} state={closed ? { districtKey: key } : undefined}
                data-place={p.id} data-locked={closed} {...previewIntent(p, closed)}>
                {closed ? <span className={styles.silhouette}><Thumb place={p} locked /></span> : <CardPhoto place={p} className={styles.thumb} photoOnly />}
                <span>
                  <strong>{closed ? lang === "ko" && hiddenTitles[p.id] || tr(p.hint) : tr(p.name)}</strong>
                  {closed && <small>{unlockText(unlock(p), p.game, p.minStars)}</small>}
                </span>
                <LineIcon name={closed ? "lock" : "chevron-right"} size={16} />
              </Link>;
            })}
            <Link className={styles.play} to={paths.gameList} state={{ chapter: areas.indexOf(area) + 1, discoveryOrigin }}>
              {fill("{} 게임하러 가기", tr(title(area)))}
            </Link>
          </section>
        </div>
      </div>
    </article>
  );
}
