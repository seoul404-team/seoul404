import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { GalleryImages, placeArtSrc, PlaceFacts, PlaceLockContent, PlacePhoto, PlaceVisual, title, useSheetDrag, useTravel, type Place } from "../../places";
import { SaveGroups, Shape } from "./SaveGroups";
import { mapIcon } from "./mapArt";
import "./mapCard.scss";

function openingLabel(place: Place, tr: (text: string) => string, hoursText: (text: string) => string) {
  const hours = place.hours;
  if (!hours) return tr(place.location ?? "");
  if (/^(매일 )?24시간( 개방| 영업)?$/.test(hours)) return tr("24시간 열려요");
  const starts = [...hours.matchAll(/(\d{1,2}:\d{2})\s*[–~-]/g)].map(match => match[1]);
  return starts.length && starts.every(time => time === starts[0]) && !/휴무|휴관|휴일 제외/.test(hours)
    ? tr(starts[0] + "에 열어요") : hoursText(hours);
}

function GalleryArtwork({ place }: { place: Place }) {
  const { tr, fill } = useDiscoveryCopy();
  const alt = fill("{} 원화", tr(place.name));
  if (place.preview && place.preview !== place.thumb) {
    return <PlaceVisual place={place} src={place.preview} alt={alt} draggable={false} />;
  }
  if (!place.thumb.startsWith("/v8/pixels/")) return null;
  // 별도 가로 원화가 없는 곳은 첫 컷에 잘린 위아래까지 원본 전체를 보여 준다.
  return <span className="sm-full-art" role="img" aria-label={alt}>
    <span style={{ borderImageSource: `url("${placeArtSrc(place.thumb)}")` }} />
  </span>;
}

export function MapCard({ place, detail, reveal, close, expand, collapse, distance, skipSummary = false }: {
  place: Place; detail: boolean; reveal: boolean; close: () => void; expand: () => void;
  collapse: () => void; distance?: string; skipSummary?: boolean;
}) {
  const { tr, fill, hoursText } = useDiscoveryCopy();
  const { groupFor, saved, locked } = useTravel();
  const { pathname, key, state } = useLocation();
  const placeState = { fromMap: pathname, fromMapKey: key, filter: state?.filter, group: state?.group, mapArea: state?.mapArea };
  const hidden = locked(place);
  const toSummary = detail && !hidden && !reveal && !skipSummary;
  const dismiss = toSummary ? collapse : close;
  const { handleProps, sheetProps } = useSheetDrag(dismiss, detail || hidden ? undefined : expand);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [changed, setChanged] = useState(false);
  const group = saved(place.id) ? groupFor(place.id) : undefined;
  const caption = place.id === "tower" ? "해 질 무렵이 제일 예쁘다냥!" :
    place.id === "jamdubong" ? "노을 질 때 오면 제일 예쁘다냥!" : place.summary;
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  if (hidden) return <>
    <button className="sm-shade sm-lock-shade" tabIndex={-1} aria-label={tr("지도로 돌아가기")} onClick={dismiss} />
    <article className="sm-card sm-locked-card tv-lock" data-detail={false} {...sheetProps}
      role="dialog" aria-modal="true" aria-label={tr("잠긴 장소 요약")} onKeyDown={event => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        dismiss();
      }}>
      <button className="tv-handle" aria-label={tr("장소 정보 닫기")} {...handleProps} />
      <button autoFocus className="sm-close" aria-label={tr("닫기")} onClick={dismiss}><img src={mapIcon("close")} alt="" /></button>
      <PlaceLockContent place={place} locationShown />
    </article>
  </>;
  async function share() {
    const url = new URL(href.placeDetail(place.id), window.location.origin).href;
    try {
      if (navigator.share) return await navigator.share({ title: place.name, url });
      await navigator.clipboard.writeText(url);
      setMessage(tr("장소 링크를 복사했어요"));
    } catch (err) {
      if ((err as Error).name !== "AbortError") setMessage(tr("공유할 수 없어요"));
    } finally { setChanged(false); }
  }
  function openGroups() {
    setMessage("");
    setSaving(true);
  }
  const actions = <footer>
    <button className="sm-save" aria-pressed={!!group} aria-haspopup="dialog" onClick={openGroups}>
      {group ? <Shape shape={group.shape} /> : <img src={mapIcon("save")} alt="" />}
      {tr(group ? "저장됨" : reveal ? "저장하기" : "저장")}
    </button>
    {!reveal && <button aria-label={tr("공유")} onClick={share}><img src={mapIcon("share")} alt="" /></button>}
    {place.visitOnHold ? <button disabled>{tr("방문 보류")}</button> :
      <a href={place.mapUrl} target="_blank" rel="noopener noreferrer">{tr("길찾기")}</a>}
  </footer>;
  const heading = <div className="sm-card-heading" data-sheet-grip={detail || undefined}>
    {detail ? <h1>{tr(place.name)}</h1> : <button onClick={expand} data-sheet-grip={!reveal || undefined}>
      <span>{tr(place.name)}</span><LineIcon name="chevron-right" size={18} />
    </button>}
    <small>{tr(place.category)}</small>
  </div>;

  return <>
    {(detail || reveal) && <button className="sm-shade" aria-label={tr(toSummary ? "장소 요약으로 돌아가기" : "지도로 돌아가기")} onClick={dismiss} />}
    {reveal ? <article className="sm-found" aria-label={tr("새로 열린 명소")}>
      <button className="sm-found-popo" onClick={expand}><img src={mapIcon("jump")} alt="" /><b>{tr("찾았다냥!")}</b></button>
      {heading}
      <p>{place.id === "jamdubong" ? tr("남산 · 전망대 · 한양도성 성곽길") : tr(title(place.area) + " · " + place.location)}</p>
      <p>{tr("새로 열린 곳이에요. 가는 법도 볼 수 있어요")}</p>
      {actions}
    </article> : <article className="sm-card" data-detail={detail} {...sheetProps} aria-label={tr(detail ? "장소 상세" : "장소 요약")}>
      <button className="tv-handle" aria-label={tr("장소 정보 닫기")} {...handleProps} />
      <button className="sm-close" aria-label={tr("닫기")} onClick={dismiss}><img src={mapIcon("close")} alt="" /></button>
      <div className="sm-card-content" key={String(detail)}>
        <div className="sm-card-intro">
          {heading}
          <p data-sheet-grip><strong>{openingLabel(place, tr, hoursText)}</strong>{distance && <span> · {tr("여기서")} {distance}</span>}</p>
          <p data-sheet-grip>
            {detail && <span className="sm-peek"><img src={mapIcon("peek")} alt="" /></span>}
            “{tr(caption ?? "")}”
          </p>
        </div>
        <HorizontalScroll className="sm-gallery" role="region" aria-label={tr("장소 이미지")} tabIndex={0} wheel>
          {detail ? <div className="sm-cover">
            <PlaceVisual place={place} src={place.wide} alt={fill("{} 그림", tr(place.name))} draggable={false} />
          </div> : <button className="sm-cover" onClick={expand} aria-label={tr(place.name) + " " + tr("장소 정보 펼치기")}>
            <PlaceVisual place={place} src={place.wide} alt="" draggable={false} />
          </button>}
          <PlacePhoto placeId={place.id} alt={fill("{} 사진", tr(place.name))} draggable={false}
            pending={<span className="sm-photo-pending" aria-hidden="true" />} />
          <GalleryImages place={place} inline />
          <GalleryArtwork place={place} />
        </HorizontalScroll>
        {detail && <PlaceFacts place={place} compact />}
      </div>
      {detail && <Link className="sm-detail-link" to={href.placeDetail(place.id)} state={placeState} aria-label={tr(place.name) + " " + tr("상세 보기")}>{tr("상세 보기")}</Link>}
      {actions}
    </article>}
    {saving && <SaveGroups placeId={place.id} close={() => setSaving(false)} done={g => {
      setSaving(false);
      setChanged(!!g);
      setMessage(g ? tr(g.name) + tr("에 찜했다냥!") : tr("저장을 취소했어요"));
    }} />}
    {message && !saving && <div className="sm-toast" role="status" data-detail={detail} data-reveal={reveal}>
      {changed && group && <Shape shape={group.shape} />}
      <strong>{message}</strong>
      {changed && <button aria-haspopup="dialog" onClick={openGroups}>{tr("그룹 바꾸기")}</button>}
    </div>}
  </>;
}
