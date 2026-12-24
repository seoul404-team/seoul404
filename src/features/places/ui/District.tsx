import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import backIcon from "./icons/back.svg?inline";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { areas, places } from "../data/catalog";
import { previewIntent } from "../data/photoIntent";
import { useTravel } from "../hooks/useTravel";
import { title } from "../model/place";
import { Cover } from "./Cover";
import { PlaceVisual } from "./PlacePhoto";
import { Row } from "./PlaceRow";
import { SeoulRow } from "./SeoulRow";
import "./district.scss";

export function District({ area, fromPin = false, courseLink }: { area: string; fromPin?: boolean; courseLink?: ReactNode }) {
  const { tr, fill, lang, back: backText } = useDiscoveryCopy();
  const { locked, countOpen, back } = useTravel();
  const { key } = useLocation();
  const district = places.filter((p) => p.area === area);
  if (!areas.includes(area)) return <Missing />;
  const found = countOpen(district);
  const famous = district.filter((p) => !p.game);
  const hidden = district.filter((p) => p.game);
  const order = ["ilmi", "jinsoa", "jamdubong", "dasan", "cliff", "lp"];
  if (area === "namsan") hidden.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const chapter = areas.indexOf(area) + 1;
  const mangwon = area === "mangwon";
  const compact = fromPin && area === "namsan";
  const origin = { districtKey: key, fromPin };
  const count = <span>{tr("열린 곳")} {found} / {district.length}</span>;
  const size = compact ? 102 : mangwon ? 142 : 112;
  return (
    <article lang={lang} className={mangwon ? "tv-district seoul-mangwon" : "tv-district"} data-pin-district={compact || undefined}>
      {compact ? <header className="tv-pin-header">
        <button aria-label={backText} onClick={back}><img src={backIcon} width={24} height={24} alt="" /></button>
        <h1>{tr(title(area))}</h1>
        <Link to={href.districtPlaces(area)}>{count}</Link>
      </header> : <Cover area={area} />}
      <div className="tv-surface tv-district-scroll" data-restore-scroll="district" key={area}>
        {!compact && (
          <>
            <Link to={href.districtPlaces(area)} className="tv-title">
              <h1>{tr(title(area))}</h1>
              {count}
              <span className="tv-next" aria-hidden="true" />
            </Link>
            <div
              className="tv-progress"
              role="progressbar"
              aria-label={tr(title(area)) + " " + tr("열린 곳")}
              aria-valuenow={found}
              aria-valuemin={0}
              aria-valuemax={district.length}
            >
              <span style={{ width: (district.length ? found / district.length : 0) * 100 + "%" }} />
            </div>
            {courseLink}
          </>
        )}
        {famous.length > 0 && (
          <>
            <h2>
              {tr("유명한 곳")} {famous.length}
              <small>{tr("바로 볼 수 있어요")}</small>
            </h2>
            <HorizontalScroll className="tv-gallery" data-restore-scroll="gallery">
              {famous.map((p, index) => (
                <Link to={href.place(p.id)} key={p.id} data-place={p.id} title={tr(p.name)} {...previewIntent(p)}>
                  <PlaceVisual
                    className="tv-thumb"
                    width={size}
                    height={mangwon ? 124 : size}
                    loading={index < (mangwon ? 3 : 4) ? "eager" : "lazy"}
                    decoding="async"
                    src={mangwon && p.cover?.startsWith("/v8/travel/") ? p.cover : p.thumb}
                    place={p}
                    alt=""
                  />
                  {tr(p.name)}
                </Link>
              ))}
            </HorizontalScroll>
          </>
        )}
        {!district.length && <p>{tr("아직 등록된 장소가 없어요")}</p>}
        <h2>
          {tr("숨은 명소")} {hidden.length}
          <small>{tr("게임을 깨면 열려요")}</small>
        </h2>
        {hidden.map((p) =>
          mangwon ? (
            <SeoulRow key={p.id} place={p} variant="district" origin={origin} />
          ) : (
            <Row place={p} key={p.id} locked={locked(p)} origin={origin} />
          ),
        )}
      </div>
      <footer className="tv-district-actions">
        <Link className="v-btn" to={paths.gameList} state={{ chapter }}>
          {fill("{} 게임하러 가기", tr(title(area)))}
        </Link>
      </footer>
    </article>
  );
}
