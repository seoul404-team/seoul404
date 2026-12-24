import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { GalleryImages } from "../ui/GalleryImages";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useNavigationType, useParams } from "react-router";
import { hasHiddenMapPoint } from "../../discover";
import { href } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { HotteokPlace } from "../ui/HotteokPlace";
import { Missing } from "../../../shared/ui/Missing";
import { useGameStore } from "../../progress";
import { guides } from "../../discover/data/guides";
import { guideCopy } from "../../discover/data/guideCopy";
import { useSheetDrag } from "../hooks/useSheetDrag";
import { useTravel } from "../hooks/useTravel";
import { proseLang, usePlaceProse } from "../hooks/usePlaceProse";
import { byId, kind, title } from "../model/place";
import { Cover } from "../ui/Cover";
import { District } from "../ui/District";
import { MapActions } from "../ui/MapActions";
import { PlaceLockContent } from "../ui/PlaceLockContent";
import { hasPlaceScene } from "../ui/PlacePopo";
import { PlaceFacts } from "../ui/PlaceFacts";
import { getPlacePhoto } from "../data/photos";
import { canPrefetch, photoIntent } from "../data/photoIntent";
import { PlaceVisual } from "../ui/PlacePhoto";

export function PlacePage({ detail = false }: { detail?: boolean }) {
  const { tr, lang, hoursText } = useDiscoveryCopy();
  const { placeId } = useParams();
  const { state } = useLocation();
  const place = byId(placeId ?? "");
  const prose = usePlaceProse(place);
  const { cleared, state: profile } = useGameStore();
  const { locked, back } = useTravel();
  const navigate = useNavigate();
  const action = useNavigationType();
  const detailPhoto = !detail && place?.preview && !locked(place) ? place.id : undefined;
  useEffect(() => {
    if (detailPhoto && canPrefetch()) void getPlacePhoto(detailPhoto);
  }, [detailPhoto]);
  const expandable = place && !locked(place) && hasPlaceScene(place.id);
  function close() {
    if (place && locked(place) && !state?.districtKey) {
      // 공유 링크나 목록에서 곧장 연 카드도 닫으면 뒤에 보이는 동네가 남는다.
      void navigate(href.district(place.area), { replace: true });
    } else back();
  }
  const { handleProps, sheetProps } = useSheetDrag(close, expandable ? () => {
    void navigate(href.placeDetail(place.id), { state: { ...state, fromSheet: place.id } });
  } : undefined);
  if (!place) return <Missing />;
  const p = place;
  const isLocked = !!p.game && locked(p);
  const handle = (
    <button type="button" autoFocus={isLocked} className="tv-handle" aria-label={tr("장소 정보 닫기")} {...handleProps} />
  );
  if (p.game && isLocked)
    return (
      <div lang={lang} className="tv-overlay" data-area={p.area} data-node-id="3916:27808"
        onKeyDown={event => { if (event.key === "Escape") close(); }}>
        <div inert aria-hidden="true">
          <District area={p.area} fromPin={state?.fromPin === true} />
        </div>
        <button className="tv-dim" aria-label={tr("닫기")} onClick={close} />
        <section className="tv-sheet tv-lock" role="dialog" aria-modal="true" aria-labelledby="locked-title" {...sheetProps}>
          {handle}
          <PlaceLockContent place={p} headingId="locked-title" locationShown={hasHiddenMapPoint(p.id)} />
        </section>
      </div>
    );
  if (!detail && p.id === "hotteok" && cleared("2-1")) return <HotteokPlace place={p} />;
  const market = p.id === "market";
  const heading = (
    <div className="tv-title">
      <h1>{tr(p.name)}</h1>
      <span className="tv-badge">{tr(kind(p))}</span>
    </div>
  );
  const guide = p.guide && guides.find((g) => g.id === p.guide);
  const summary = (
    <div lang={lang} className="tv-summary" data-place={p.id} data-area={p.area}>
      <button className="tv-map-back" onClick={back} aria-label={tr("닫기")}>
        <span>
          <LineIcon name="map-pin" size={20} />
          {tr(title(p.area))} · {tr(p.name)}
        </span>
      </button>
      <section className="tv-sheet" data-expandable={expandable || undefined} {...sheetProps}>
        {handle}
        {heading}
        <p>{tr(p.info)}</p>
        <Link
          className="tv-summary-link"
          {...photoIntent(p.id, { gallery: true })}
          to={href.placeDetail(p.id)}
          state={state}
          aria-label={tr(p.name) + " " + tr("상세 보기")}
        >
          <PlaceVisual
            preview
            className="tv-preview"
            width={382}
            height={150}
            src={p.preview ?? p.thumb}
            place={p}
            alt=""
          />
        </Link>
        {p.hours && (
          <div className="tv-hours">
            {!market && <h2>{tr("영업시간")}</h2>}
            {hoursText(p.hours)}
          </div>
        )}
        {p.price && (
          <>
            <h2>{tr("대표 가격")}</h2>
            <p lang={proseLang(prose.price ?? "")}>{prose.price}</p>
          </>
        )}
        <h2>{tr("가는 법")}</h2>
        <p lang={proseLang(prose.directions ?? "")}>{prose.directions}</p>
        <h2>{tr("여기서 쓰는 팁")}</h2>
        <p>
          {guide ? (
            <Link to={href.guide(guide.id)}>
              {guideCopy(profile.language).tr(guide.title)} <LineIcon name="chevron-right" size={14} />
            </Link>
          ) : p.tip ? <span lang={proseLang(prose.tip ?? "")}>{prose.tip}</span> : tr(p.summary ?? "")}
        </p>
        <MapActions place={p} summary />
      </section>
    </div>
  );
  if (!detail) return summary;
  const full = (
    <article lang={lang} className="tv-detail">
      <Cover area={p.area} place={p} />
      <div className="tv-surface">
        {heading}
        <p>{tr(p.location ?? p.info)}</p>
        <p>{tr(p.summary ?? "")}</p>
        <GalleryImages place={p} />
        <PlaceFacts place={p} />
        <MapActions place={p} />
      </div>
    </article>
  );
  if (action === "PUSH" && state?.fromSheet === p.id) {
    return <SheetTransition underlay={summary}>{full}</SheetTransition>;
  }
  return full;
}

// 드래그로 진입할 때만 원래 시트를 남긴다. 전환 중에는 뒤쪽 버튼을 누르거나 읽을 수 없다.
function SheetTransition({ underlay, children }: { underlay: ReactNode; children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const [entering, setEntering] = useState(true);
  useLayoutEffect(() => {
    const animation = container.current?.querySelector(".tv-detail")?.getAnimations?.()[0];
    if (!animation) {
      setEntering(false);
      return;
    }
    let active = true;
    const finish = () => { if (active) setEntering(false); };
    animation.finished.then(finish, finish);
    return () => { active = false; };
  }, []);
  return (
    <div className="tv-sheet-transition" ref={container} data-entering={entering || undefined}>
      {entering && <div inert>{underlay}</div>}
      {children}
    </div>
  );
}
