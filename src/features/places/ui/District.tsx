import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { areas, places } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { title } from "../model/place";
import { Cover } from "./Cover";
import { Row, Thumb } from "./PlaceRow";
import { SeoulRow } from "./SeoulRow";

export function District({ area }: { area: string }) {
  const { locked, countDiscovered } = useTravel();
  const district = places.filter((p) => p.area === area);
  if (!district.length) return <Missing />;
  const found = countDiscovered(district);
  const famous = district.filter((p) => !p.game);
  const hidden = district.filter((p) => p.game);
  const order = ["ilmi", "jinsoa", "jamdubong", "dasan", "cliff", "lp"];
  if (area === "namsan") hidden.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const chapter = areas.indexOf(area) + 1;
  const mangwon = area === "mangwon";
  return (
    <article className={mangwon ? "tv-district seoul-mangwon" : "tv-district"}>
      <Cover area={area} />
      <div className="tv-surface">
        <Link to={paths.placeList} state={{ area }} className="tv-title">
          <h1>{title(area)}</h1>
          <span>
            열린 곳 {found} / {district.length}
          </span>
          {!mangwon && <span className="tv-next" />}
        </Link>
        {!mangwon && (
          <div className="tv-progress">
            <span style={{ width: (found / district.length) * 100 + "%" }} />
          </div>
        )}
        {famous.length > 0 && (
          <>
            <h2>
              유명한 곳 {famous.length}
              <small>바로 볼 수 있어요</small>
            </h2>
            <div className="tv-gallery">
              {famous.map((p) => (
                <Link to={href.place(p.id)} key={p.id} data-place={p.id}>
                  <Thumb place={p} locked={false} />
                  {p.name}
                </Link>
              ))}
            </div>
          </>
        )}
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
        <footer>
          <Link className="v-btn" to={paths.gameList} state={{ chapter }}>
            {title(area)} 게임하러 가기
          </Link>
        </footer>
      </div>
    </article>
  );
}
