import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { href, paths } from "../../../shared/navigation/paths";
import { areas, canPrefetch, places, PlacePhoto, previewIntent, Thumb, title, unlock, useTravel, type Place } from "../../places";
import { useGameStore } from "../../progress";
import { courseCover, courses, courseStops, recommendations } from "../data/courses";
import { districtInks, districtTones, seoulInk, waterColor } from "../data/districtColors";
import { featured } from "../data/seoul";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { mapIcon } from "./mapArt";
import { Shape } from "./SaveGroups";
import styles from "./SheetPicks.module.scss";

// 다섯 동네 밖에서는 서울 전체를 뜻하는 한강색 뱃지를 보여 준다.
export function DistrictBadge({ area }: { area?: string }) {
  const { tr } = useDiscoveryCopy();
  const key = area as keyof typeof districtTones;
  return <em className={styles.badge} style={{ "--ground": area ? districtTones[key].ground : waterColor, "--ink": area ? districtInks[key] : seoulInk } as CSSProperties}>{tr(area ? title(area) : "서울")}</em>;
}

// 화면에 가까워진 사진만 받는다. 사진이 없거나 데이터를 아낄 때는 픽셀 원화를 보여 준다.
export function SheetPhoto({ place }: { place: Place }) {
  const frame = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!canPrefetch()) return;
    if (!("IntersectionObserver" in window)) return setNear(true);
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: "80px" });
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  return <span ref={frame} className={styles.photo}>
    <Thumb place={place} locked={false} />
    {near && <PlacePhoto placeId={place.id} alt="" />}
  </span>;
}

export function SaveButton({ place, className, save }: { place: Place; className: string; save: (id: string) => void }) {
  const { tr } = useDiscoveryCopy();
  const { saved, groupFor } = useTravel();
  const group = saved(place.id) ? groupFor(place.id) : undefined;
  return <button type="button" className={className} aria-label={tr(place.name) + " " + tr(group ? "저장 그룹 변경" : "저장")}
    aria-haspopup="dialog" onClick={() => save(place.id)}>
    {group ? <Shape shape={group.shape} /> : <img src={mapIcon("save")} alt="" />}
  </button>;
}

export function SheetPicks({ area, choose, save }: { area?: string; choose: (place: Place) => void; save: (id: string) => void }) {
  const { tr, fill, unlockText } = useDiscoveryCopy();
  const { isOpen } = useTravel();
  const { canPlay } = useGameStore();
  const where = tr(area ? title(area) : "서울");
  const near = places.filter(p => (!area || p.area === area) && !p.visitOnHold);
  const open = near.filter(isOpen);
  // 서울 전체에서는 한 동네로 몰리지 않게 번갈아 고른다.
  const pick = (list: Place[]) => (area ? list : [0, 1].flatMap(i => areas.flatMap(a => list.filter(p => p.area === a)[i] ?? []))).slice(0, 8);
  const eatery = (p: Place) => p.category === "먹거리" || p.category === "카페/바";
  const highlights = featured(area, isOpen).filter(p => !eatery(p));
  const sights = [...new Set([...highlights, ...pick(open.filter(p => !eatery(p)))])].slice(0, 8);
  const locked = near.filter(p => p.game && !isOpen(p));
  const next = locked.find(p => canPlay(p.game!)) ?? locked[0];
  const sections = [
    ["{} 가볼 만한 곳", sights],
    ["{} 추천 맛집", pick(open.filter(p => p.category === "먹거리"))],
    ["{} 추천 카페", pick(open.filter(p => p.category === "카페/바"))],
  ] as const;

  return <>
    <HorizontalScroll className={styles.courses} data-restore-scroll="courses">
      {recommendations(area).map(card => {
        const stops = courseStops(card.id, area);
        const cover = courseCover(card.id, area, isOpen);
        return <Link key={card.id} to={href.course(card.id)} state={{ area }}>
          <span className={styles.cover}>
            {cover ? <SheetPhoto place={cover} /> : <Thumb place={stops[0]} locked />}
            <DistrictBadge area={stops[0].area} />
            <b>{fill("{}곳", stops.length)}</b>
          </span>
          <strong>{tr(courses[card.id].name)}</strong>
          <small>{tr(card.text)}</small>
          <span className={styles.stops}>{stops.slice(0, 6).map(p => <Thumb key={p.id} place={p} locked={!isOpen(p)} />)}</span>
        </Link>;
      })}
    </HorizontalScroll>
    {sections.map(([name, list]) => list.length > 0 && <section key={name} className={styles.section}>
      <h3>{fill(name, where)}</h3>
      <HorizontalScroll className={styles.strip} data-restore-scroll={name}>
        {list.map(p => <div key={p.id}>
          {area ? <button type="button" onClick={() => choose(p)} {...previewIntent(p)}><SheetPhoto place={p} /><strong>{tr(p.name)}</strong></button> :
            <Link to={href.place(p.id)} state={{ filter: "전체" }} {...previewIntent(p)}><SheetPhoto place={p} /><strong>{tr(p.name)}</strong></Link>}
          <SaveButton place={p} className={styles.save} save={save} />
        </div>)}
      </HorizontalScroll>
    </section>)}
    {next && <section className={styles.section}>
      <Link className={styles.game} to={canPlay(next.game!) ? href.tutorial(next.game!) : paths.exploration}
        state={canPlay(next.game!) ? { secretPin: next.id } : { code: next.game, placeId: next.id }}>
        <strong>{fill("{} 숨은 명소 {}곳이 잠겨 있어요", where).replace("{}", String(locked.length))}</strong>
        <small>{unlockText(unlock(next), next.game, next.minStars)}</small>
        <span className={styles.secrets}>{locked.slice(0, 6).map(p => <Thumb key={p.id} place={p} locked />)}</span>
        <b>{tr("게임하고 열기")}</b>
      </Link>
    </section>}
  </>;
}
