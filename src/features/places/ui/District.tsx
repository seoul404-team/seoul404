import { usePreviewWarmup } from "../hooks/usePreviewWarmup";
import { Link } from "react-router";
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

export function District({ area }: { area: string }) {
  const { locked, countOpen } = useTravel();
  const panel = usePreviewWarmup(area);
  const district = places.filter((p) => p.area === area);
  if (!areas.includes(area)) return <Missing />;
  const found = countOpen(district);
  const famous = district.filter((p) => !p.game);
  const hidden = district.filter((p) => p.game);
  const order = ["ilmi", "jinsoa", "jamdubong", "dasan", "books", "lp"];
  if (area === "namsan") hidden.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const chapter = areas.indexOf(area) + 1;
  const mangwon = area === "mangwon";
  return (
    <article className={mangwon ? "tv-district seoul-mangwon" : "tv-district"}>
      <Cover area={area} />
      <div ref={panel} className="tv-surface tv-district-scroll" data-restore-scroll="district" key={area}>
        <Link to={paths.placeList} state={{ area }} className="tv-title">
          <h1>{title(area)}</h1>
          <span>
            열린 곳 {found} / {district.length}
          </span>
          <span className="tv-next" aria-hidden="true" />
        </Link>
        <div
          className="tv-progress"
          role="progressbar"
          aria-label={title(area) + " 열린 곳"}
          aria-valuenow={found}
          aria-valuemin={0}
          aria-valuemax={district.length}
        >
          <span style={{ width: (district.length ? found / district.length : 0) * 100 + "%" }} />
        </div>
        {famous.length > 0 && (
          <>
            <h2>
              유명한 곳 {famous.length}
              <small>바로 볼 수 있어요</small>
            </h2>
            <HorizontalScroll className="tv-gallery" data-restore-scroll="gallery">
              {famous.map((p, index) => (
                <Link to={href.place(p.id)} key={p.id} data-place={p.id} title={p.name} {...previewIntent(p)}>
                  <PlaceVisual
                    className="tv-thumb"
                    width={mangwon ? 142 : 112}
                    height={mangwon ? 124 : 112}
                    loading={index < (mangwon ? 3 : 4) ? "eager" : "lazy"}
                    decoding="async"
                    src={mangwon && p.cover?.startsWith("/v8/travel/") ? p.cover : p.thumb}
                    place={p}
                    alt=""
                  />
                  {p.name}
                </Link>
              ))}
            </HorizontalScroll>
          </>
        )}
        {!district.length && <p>아직 등록된 장소가 없어요</p>}
        <h2>
          숨은 명소 {hidden.length}
          <small>게임을 깨면 열려요</small>
        </h2>
        {hidden.map((p) =>
          mangwon ? (
            <SeoulRow key={p.id} place={p} variant="district" />
          ) : (
            <Row place={p} key={p.id} locked={locked(p)} simple />
          ),
        )}
      </div>
      <footer className="tv-district-actions">
        <Link className="v-btn" to={paths.gameList} state={{ chapter }}>
          {title(area)} 게임하러 가기
        </Link>
      </footer>
    </article>
  );
}
