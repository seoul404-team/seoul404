import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import type { Place } from "../data/catalog";
import { canPrefetch, previewIntent } from "../data/photoIntent";
import { queuePhoto } from "../data/photoQueue";
import { cachedPhoto, getPlacePhoto } from "../data/photos";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useTravel } from "../hooks/useTravel";
import { title, unlock } from "../model/place";
import { PlacePhoto } from "./PlacePhoto";
import { Thumb } from "./Thumb";
import styles from "./PlaceTile.module.scss";

// 동네 상세는 실사만 쓰고, 발견 시트는 사진 아래에 도트 썸네일을 깔아 둔다.
export function CardPhoto({ place, className = "", pixel = false, photoOnly = false }: {
  place: Place; className?: string; pixel?: boolean; photoOnly?: boolean;
}) {
  const frame = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  const [missing, setMissing] = useState(() => !canPrefetch());
  useEffect(() => {
    if (near || !canPrefetch()) return;
    const show = (photo?: Blob) => { setMissing(!photo); setNear(true); };
    const cached = cachedPhoto(place.id);
    if (cached) return show(cached);
    const load = () => queuePhoto(() => getPlacePhoto(place.id).then(show));
    if (!("IntersectionObserver" in window)) return load();
    let cancel: (() => void) | undefined;
    const observer = new IntersectionObserver(entries => {
      cancel?.();
      cancel = entries.at(-1)!.isIntersecting ? load() : undefined;
    }, { rootMargin: "80px" });
    observer.observe(frame.current!);
    return () => { observer.disconnect(); cancel?.(); };
  }, [near, place.id]);
  return <span ref={frame} className={styles.photo + " " + className}>
    {!photoOnly && (pixel || missing) && <Thumb place={place} locked={false} />}
    {near && <PlacePhoto placeId={place.id} alt="" photoOnly={photoOnly} />}
  </span>;
}

export function PlaceTile({ place, filter, showArea = false, photoOnly }: {
  place: Place; filter?: string; showArea?: boolean; photoOnly?: boolean;
}) {
  const { key } = useLocation();
  const { tr, unlockText } = useDiscoveryCopy();
  const { locked } = useTravel();
  const hidden = locked(place);
  return <Link className={styles.tile} to={href.place(place.id)} state={{ filter, listKey: hidden ? key : undefined }} data-place={place.id} data-locked={hidden}
    {...previewIntent(place, hidden)}>
    {hidden ? <span className={styles.locked}><Thumb place={place} locked /><i><LineIcon name="lock" size={16} /></i></span> :
      <CardPhoto place={place} className={styles.square} photoOnly={photoOnly} />}
    <strong>{tr(hidden ? place.hint : place.name)}</strong>
    {(hidden || showArea) && <small>{hidden ? unlockText(unlock(place), place.game, place.minStars) : tr(title(place.area))}</small>}
  </Link>;
}

// 열린 곳을 먼저 보여 주고 잠긴 곳은 뒤에 모은다.
export function PlaceGrid({ places, filter, showArea }: { places: Place[]; filter?: string; showArea?: boolean }) {
  const { locked } = useTravel();
  const ordered = [...places.filter(p => !locked(p)), ...places.filter(locked)];
  return <div className={styles.grid}>
    {ordered.map(p => <PlaceTile key={p.id} place={p} filter={filter} showArea={showArea} />)}
  </div>;
}
