import { useRef } from "react";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useSaving } from "../hooks/useSaving";
import { href } from "../../../shared/navigation/paths";
import { closeOnEscape } from "../../../shared/ui/Dialog";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { GalleryImages, PlaceLockContent, PlacePhoto, PlaceVisual, SaveIcon, title, type usePlaceSheet, useSheetDrag, useTravel, type Place } from "../../places";
import { useGameStore } from "../../progress";
import { popoSheet } from "../../../shared/assets/popo";
import { useSheetExit } from "../../../shared/ui/sheetExit";
import { mapIcon, mapSheets } from "./mapArt";
import "./mapCard.scss";

function openingLabel(place: Place, tr: (text: string) => string, hoursText: (text: string) => string) {
  const hours = place.hours;
  if (!hours) return "";
  if (/^(매일 )?24시간( 개방| 영업)?$/.test(hours)) return tr("24시간 열려요");
  const starts = [...hours.matchAll(/(\d{1,2}:\d{2})\s*[–~-]/g)].map(match => match[1]);
  return starts.length && starts.every(time => time === starts[0]) && !/휴무|휴관|휴일 제외/.test(hours)
    ? tr(starts[0] + "에 열어요") : hoursText(hours);
}

export function MapCard({ place, reveal, leaving, close, expand, distance, steps, inline }: {
  place: Place; reveal: boolean; leaving?: boolean; close: () => void; expand: () => void; distance?: string;
  inline?: boolean;
  steps?: ReturnType<typeof usePlaceSheet>;
}) {
  const { tr, fill, hoursText } = useDiscoveryCopy();
  const { groupFor, saved, locked } = useTravel();
  const { state: progress } = useGameStore();
  const hidden = locked(place);
  // 묶음 목록 안의 카드와 포포가 숨는 연출이 있는 카드는 따로 내려 보내지 않는다.
  const sheet = useRef<HTMLElement>(null);
  useSheetExit(sheet, mapSheets);
  const { handleProps, sheetProps } = useSheetDrag(close, hidden ? undefined : expand, steps?.cycle);
  const collapsed = steps?.step === 0;
  const label = tr(hidden ? place.hint : place.name);
  const grip = <button className="tv-handle" aria-expanded={steps && !collapsed}
    aria-label={steps ? tr("숨은 명소") + " · " + label : tr("장소 정보 닫기")} {...handleProps}>
    {collapsed && <span>{label}</span>}
  </button>;
  const { save, say, view } = useSaving(reveal);
  const group = saved(place.id) ? groupFor(place.id) : undefined;
  const caption = place.id === "tower" ? "해 질 무렵이 제일 예쁘다냥!" :
    place.id === "jamdubong" ? "노을 질 때 오면 제일 예쁘다냥!" : place.summary;
  if (hidden && inline) return <article className="tv-lock" aria-label={label}>
    <PlaceLockContent place={place} locationShown />
  </article>;
  if (hidden) return <>
    <button className="sm-shade sm-lock-shade" tabIndex={-1} aria-label={tr("지도로 돌아가기")} onClick={close} />
    <article ref={sheet} className="sm-card sm-locked-card tv-lock" data-step={steps?.step} {...sheetProps}
      role="dialog" aria-modal="true" aria-label={tr("잠긴 장소 요약")} onKeyDown={closeOnEscape(close)}>
      {grip}
      <button autoFocus className="sm-close" aria-label={tr("닫기")} onClick={close}><LineIcon name="close" /></button>
      <div className="tv-lock-body" hidden={collapsed}><PlaceLockContent place={place} locationShown /></div>
    </article>
  </>;
  async function share() {
    const url = new URL(import.meta.env.BASE_URL + href.placeDetail(place.id).slice(1), window.location.origin).href;
    try {
      if (navigator.share) return await navigator.share({ title: place.name, url });
      await navigator.clipboard.writeText(url);
      say(tr("장소 링크를 복사했어요"));
    } catch (err) {
      if ((err as Error).name !== "AbortError") say(tr("공유할 수 없어요"));
    }
  }
  const actions = <footer>
    <button className="sm-save" aria-pressed={!!group} aria-haspopup="dialog" onClick={() => save(place.id)}>
      <SaveIcon saved={!!group} art={group && mapIcon(group.shape)} />
      {tr(group ? "저장됨" : reveal ? "저장하기" : "저장")}
    </button>
    {!reveal && <button aria-label={tr("공유")} onClick={share}><img src={mapIcon("share")} alt="" /></button>}
    {place.visitOnHold ? <button disabled>{tr("방문 보류")}</button> :
      <a href={place.mapUrl} target="_blank" rel="noopener noreferrer">{tr("길찾기")}</a>}
  </footer>;
  const heading = <div className="sm-card-heading">
    <button onClick={expand} data-sheet-grip={!inline && !reveal || undefined}>
      <span>{tr(place.name)}</span><LineIcon name="chevron-right" size={16} />
    </button>
  </div>;

  const photo = <PlacePhoto placeId={place.id} alt={fill("{} 사진", tr(place.name))} draggable={false}
    pending={<span className="sm-photo-pending" aria-hidden="true" />} />;

  return <>
    {reveal && <button className="sm-shade" aria-label={tr("지도로 돌아가기")} onClick={close} />}
    {reveal ? <article className="sm-found" data-leaving={leaving || undefined} inert={leaving} aria-label={tr("새로 열린 명소")}>
      <i className="sm-found-popo" aria-hidden="true" style={{ backgroundImage: `url("${popoSheet(progress.color)}")` }} />
      <div>
        <PlaceVisual place={place} alt="" draggable={false} />
        <small>{tr("쉿, 여긴 아는 사람만 안다냥")}</small>
        {heading}
        <p>{tr(caption ?? title(place.area))}</p>
        {actions}
      </div>
    </article> : <article ref={inline ? undefined : sheet} className={inline ? "sm-stack-card" : "sm-card"} data-step={steps?.step}
      {...(inline ? {} : sheetProps)} aria-label={inline ? label : tr("장소 요약")}>
      {!inline && <>
        {grip}
        <button className="sm-close" aria-label={tr("닫기")} onClick={close}><LineIcon name="close" /></button>
      </>}
      <div className="sm-card-content" hidden={collapsed}>
        <div className="sm-card-intro">
          {heading}
          <p data-sheet-grip={!inline || undefined}><strong>{openingLabel(place, tr, hoursText)}</strong>{distance && <span>{place.hours && " · "}{tr("여기서")} {distance}</span>}</p>
          <p data-sheet-grip={!inline || undefined}>“{tr(caption ?? "")}”</p>
        </div>
        <HorizontalScroll className="sm-gallery" role="region" aria-label={tr("장소 이미지")} tabIndex={0} wheel>
          <button className="sm-photo-expand" onClick={expand} aria-label={tr(place.name) + " " + tr("장소 정보 펼치기")}>
            {photo}
          </button>
          <GalleryImages place={place} inline />
        </HorizontalScroll>
      </div>
      {!collapsed && actions}
    </article>}
    {view}
  </>;
}
