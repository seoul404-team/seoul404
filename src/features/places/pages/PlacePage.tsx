import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { GalleryImages } from "../ui/GalleryImages";
import { Navigate, useLocation, useNavigate, useNavigationType, useParams } from "react-router";
import { hasHiddenMapPoint } from "../../discover";
import { href, paths } from "../../../shared/navigation/paths";
import { HotteokPlace } from "../ui/HotteokPlace";
import { Missing } from "../../../shared/ui/Missing";
import { useGameStore } from "../../progress";
import { useSheetDrag } from "../hooks/useSheetDrag";
import { useTravel } from "../hooks/useTravel";
import { byId, kind, mapFocus } from "../model/place";
import { Cover } from "../ui/Cover";
import { District } from "../ui/District";
import { MapActions } from "../ui/MapActions";
import { PlaceLockContent } from "../ui/PlaceLockContent";
import { PlaceFacts } from "../ui/PlaceFacts";

export function PlacePage({ detail = false }: { detail?: boolean }) {
  const { tr, lang } = useDiscoveryCopy();
  const { placeId } = useParams();
  const { state } = useLocation();
  const place = byId(placeId ?? "");
  const { cleared } = useGameStore();
  const { locked, back } = useTravel();
  const navigate = useNavigate();
  const action = useNavigationType();
  const fromList = !!state?.districtKey || !!state?.listKey;
  function close() {
    if (place && !fromList) {
      void navigate(href.district(place.area), { replace: true });
    } else back();
  }
  const { handleProps, sheetProps } = useSheetDrag(close);
  if (!place) return <Missing />;
  const p = place;
  if (p.game && locked(p))
    return (
      <div lang={lang} className="tv-overlay" data-area={p.area} data-node-id="3916:27808"
        onKeyDown={event => { if (event.key === "Escape") close(); }}>
        <div inert aria-hidden="true">
          <District area={p.area} />
        </div>
        <button className="tv-dim" aria-label={tr("닫기")} onClick={close} />
        <section className="tv-sheet tv-lock" role="dialog" aria-modal="true" aria-labelledby="locked-title" {...sheetProps}>
          <button type="button" autoFocus className="tv-handle" aria-label={tr("장소 정보 닫기")} {...handleProps} />
          <PlaceLockContent place={p} headingId="locked-title" locationShown={hasHiddenMapPoint(p.id)} />
        </section>
      </div>
    );
  if (!detail && p.id === "hotteok" && cleared("2-1")) return <HotteokPlace place={p} />;
  // 열린 장소는 발견 지도의 카드로 보여 준다. 앱 안의 목록에서 왔다면 카드를 닫을 때 그 목록으로 돌아간다.
  if (!detail) return <Navigate replace to={paths.discover}
    state={{ ...mapFocus(p), filter: state?.filter, returns: action === "PUSH" || fromList }} />;
  return (
    <article lang={lang} className="tv-detail">
      <Cover place={p} />
      <div className="tv-surface">
        <div className="tv-title">
          <h1>{tr(p.name)}</h1>
          <span className="tv-badge">{tr(kind(p))}</span>
        </div>
        <p>{tr(p.location ?? p.info)}</p>
        <p>{tr(p.summary ?? "")}</p>
        <GalleryImages place={p} />
        <PlaceFacts place={p} />
        <MapActions place={p} />
      </div>
    </article>
  );
}
