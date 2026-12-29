import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Navigate, useLocation, useNavigate, useNavigationType, useParams } from "react-router";
import { hasHiddenMapPoint } from "../../discover";
import { href, paths } from "../../../shared/navigation/paths";
import { HotteokPlace } from "../ui/HotteokPlace";
import { Missing } from "../../../shared/ui/Missing";
import { closeOnEscape } from "../../../shared/ui/Dialog";
import { useGameStore } from "../../progress";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { usePlaceSheet, useSheetDrag } from "../hooks/useSheetDrag";
import { useTravel } from "../hooks/useTravel";
import { byId, mapFocus } from "../model/place";
import { District } from "../ui/District";
import { PlaceLockContent } from "../ui/PlaceLockContent";
import { PlaceDetail } from "../ui/PlaceDetail";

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
  const { step, cycle } = usePlaceSheet(placeId);
  const { handleProps, sheetProps } = useSheetDrag(close, undefined, cycle);
  if (!place) return <Missing />;
  const p = place;
  if (p.game && locked(p))
    return (
      <div lang={lang} className="tv-overlay" data-area={p.area} data-node-id="3916:27808"
        onKeyDown={closeOnEscape(close)}>
        <div inert aria-hidden="true">
          <District area={p.area} />
        </div>
        <button className="tv-dim" aria-label={tr("닫기")} onClick={close} />
        <section className="tv-sheet tv-lock" role="dialog" aria-modal="true" data-step={step} aria-label={tr(p.hint)} {...sheetProps}>
          <button type="button" autoFocus className="tv-handle" aria-expanded={step > 0}
            aria-label={tr("숨은 명소") + " · " + tr(p.hint)} {...handleProps}>
            {step === 0 && <span>{tr(p.hint)}</span>}
          </button>
          <button type="button" className="tv-lock-close" aria-label={tr("장소 정보 닫기")} onClick={close}>
            <LineIcon name="close" />
          </button>
          <div className="tv-lock-body" hidden={step === 0}>
            <PlaceLockContent place={p} locationShown={hasHiddenMapPoint(p.id)} />
          </div>
        </section>
      </div>
    );
  if (!detail && p.id === "hotteok" && cleared("2-1")) return <HotteokPlace place={p} />;
  // 열린 장소는 발견 지도의 카드로 보여 준다. 앱 안의 목록에서 왔다면 카드를 닫을 때 그 목록으로 돌아간다.
  if (!detail) return <Navigate replace to={paths.discover}
    state={{ ...mapFocus(p), filter: state?.filter, returns: action === "PUSH" || fromList }} />;
  return <PlaceDetail place={p} />;
}
