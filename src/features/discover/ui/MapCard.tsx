import { useEffect, useState } from "react";
import { href } from "../../../shared/navigation/paths";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { PlaceVisual, title, useTravel, type Place } from "../../places";
import { PlacePhoto } from "../../places/ui/PlacePhoto";
import { PlaceFacts } from "../../places/ui/PlaceFacts";
import { useSheetDrag } from "../../places/hooks/useSheetDrag";
import { SaveGroups, Shape } from "./SaveGroups";
import "./mapCard.scss";

const art = "/v8/discovery/";

function openingLabel(place: Place) {
  const hours = place.hours;
  if (!hours) return place.location;
  if (/^(매일 )?24시간( 개방| 영업)?$/.test(hours)) return "24시간 열려요";
  const starts = [...hours.matchAll(/(\d{1,2}:\d{2})\s*[–~-]/g)].map(match => match[1]);
  return starts.length && starts.every(time => time === starts[0]) && !/휴무|휴관|휴일 제외/.test(hours)
    ? starts[0] + "에 열어요" : hours;
}

function Popo({ jump }: { jump?: boolean }) {
  return jump ? <span className="sm-jump">
    <img src={art+"jump.svg"} alt="" /><b>찾았다!</b>
    <i className="sm-spark" /><i className="sm-spark" /><i className="sm-spark" />
  </span>
    : <span className="sm-peek"><img src={art+"peek.svg"} alt="" /></span>;
}

export function MapCard({ place, detail, reveal, close, expand, distance }: {
  place: Place; detail: boolean; reveal: boolean; close: () => void; expand: () => void; distance?: string;
}) {
  const { groupFor, saved } = useTravel();
  const { handleProps, sheetProps } = useSheetDrag(close, detail ? undefined : expand);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [changed, setChanged] = useState(false);
  const group = saved(place.id) ? groupFor(place.id) : undefined;
  const hidden = !!place.game;
  const caption = place.id === "tower" ? "해 질 무렵이 제일 예쁘다냥!" :
    place.id === "jamdubong" ? "노을 질 때 오면 제일 예쁘다냥!" : place.summary;
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  async function share() {
    const url = new URL(href.placeDetail(place.id), window.location.origin).href;
    try {
      if (navigator.share) return await navigator.share({ title: place.name, url });
      await navigator.clipboard.writeText(url);
      setMessage("장소 링크를 복사했어요");
    } catch (err) {
      if ((err as Error).name !== "AbortError") setMessage("공유할 수 없어요");
    } finally { setChanged(false); }
  }
  const actions = <footer>
    <button className="sm-save" aria-pressed={!!group} onClick={() => setSaving(true)}>
      {group ? <Shape shape={group.shape} /> : <img src={art+"save.svg"} alt="" />}
      {group ? "저장됨" : reveal ? "저장하기" : "저장"}
    </button>
    {!reveal && <button aria-label="공유" onClick={share}><img src={art+"share.svg"} alt="" /></button>}
    {place.visitOnHold ? <button disabled>방문 보류</button> :
      <a href={place.mapUrl} target="_blank" rel="noopener noreferrer">길찾기</a>}
  </footer>;
  const heading = <div className="sm-card-heading" data-sheet-grip={detail || undefined}>
    {detail ? <h1>{place.name}</h1> : <button onClick={expand}>{place.name}<LineIcon name="chevron-right" size={20} /></button>}
    {hidden ? <span className="sm-secret-tag">숨은 명소</span> : <small>{place.category}</small>}
  </div>;

  return <>
    {(detail || reveal) && <button className="sm-shade" aria-label="지도로 돌아가기" onClick={close} />}
    {reveal ? <article className="sm-found" aria-label="새로 열린 명소">
      <button className="sm-found-popo" onClick={expand}><img src={art+"jump.svg"} alt="" /><b>찾았다냥!</b></button>
      {heading}
      <p>{place.id === "jamdubong" ? "남산 · 전망대 · 한양도성 성곽길" : title(place.area) + " · " + place.location}</p>
      <p>새로 열린 곳이에요. 가는 법도 볼 수 있어요</p>
      {actions}
    </article> : <article className="sm-card" data-detail={detail} {...sheetProps} aria-label={detail ? "장소 상세" : "장소 요약"}>
      <button className="tv-handle" aria-label="장소 정보 닫기" {...handleProps} />
      <button className="sm-close" aria-label="닫기" onClick={close} />
      <div className="sm-card-content" key={String(detail)}>
        {heading}
        <p data-sheet-grip><strong>{openingLabel(place)}</strong>{distance && <span> · 여기서 {distance}</span>}</p>
        <p data-sheet-grip>{detail && !hidden && <Popo />}“{caption}”</p>
        <HorizontalScroll className="sm-gallery" aria-label="장소 이미지">
          <button onClick={detail ? undefined : expand} disabled={detail} aria-label={place.name + " 상세 보기"}>
            <PlaceVisual place={place} src={place.wide} alt="" draggable={false} />
            {detail && hidden && <Popo jump />}
          </button>
          <PlacePhoto placeId={place.id} alt={place.name + " 사진"} draggable={false}
            pending={<span className="sm-photo-pending" aria-hidden="true" />} />
          {place.preview && place.preview !== place.thumb && <PlaceVisual place={place} src={place.preview} alt={place.name + " 원화"} draggable={false} />}
        </HorizontalScroll>
        {detail && <PlaceFacts place={place} compact />}
      </div>
      {actions}
    </article>}
    {saving && <SaveGroups placeId={place.id} close={() => setSaving(false)} done={g => {
      setSaving(false);
      setChanged(!!g);
      setMessage(g ? g.name + "에 찜했다냥!" : "저장을 취소했어요");
    }} />}
    {message && !saving && <div className="sm-toast" role="status" data-detail={detail} data-reveal={reveal}>
      {changed && group && <Shape shape={group.shape} />}
      <strong>{message}</strong>
      {changed && <button onClick={() => setSaving(true)}>그룹 바꾸기</button>}
    </div>}
  </>;
}
