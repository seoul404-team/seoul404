import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { HotteokPlace } from "../ui/HotteokPlace";
import { Missing } from "../../../shared/ui/Missing";
import { useGameStore } from "../../progress";
import { useTravel } from "../hooks/useTravel";
import { asset, byId, kind, title, unlock } from "../model/place";
import { Cover } from "../ui/Cover";
import { District } from "../ui/District";
import { MapActions } from "../ui/MapActions";
import { Thumb } from "../ui/PlaceRow";

export function PlacePage({ detail = false }: { detail?: boolean }) {
  const { placeId } = useParams();
  const { state } = useLocation();
  const place = byId(placeId ?? "");
  const { canPlay } = useGameStore();
  const { locked, visit, back } = useTravel();
  useEffect(() => {
    if (place) visit(place);
  }, [place, visit]);
  if (!place) return <Missing />;
  const p = place;
  if (p.game && locked(p))
    return (
      <div className="tv-overlay" data-area={p.area}>
        <div inert>
          <District area={p.area} />
        </div>
        <button className="tv-dim" aria-label="닫기" onClick={back} />
        <section className="tv-sheet tv-lock">
          <button className="tv-handle" onClick={back} aria-label="닫기" />
          {p.id === "riverside" || p.id === "night" ? (
            <img
              className="tv-thumb tv-locked-symbol"
              src={
                p.id === "riverside" ? "/v8/discover/riverside-large.svg" : "/v8/travel/night-tile.svg"
              }
              alt=""
            />
          ) : (
            <Thumb place={p} locked />
          )}
          <h1>{p.hint}</h1>
          <p>
            {p.clue ?? title(p.area) + " · " + p.category}
            <br />
            {p.id === "riverside" ? "2-2 한강 라면에서 별 1개를 받으면 열려요" : unlock(p)}
          </p>
          {canPlay(p.game) ? (
            <Link className="v-btn" to={href.tutorial(p.game)}>
              게임으로 열기
            </Link>
          ) : (
            <Link className="v-btn" to={paths.exploration} state={{ code: p.game }}>
              잠금 해제 방법 보기
            </Link>
          )}
          <small>정확한 위치와 이름은 게임을 깨면 보여요</small>
        </section>
      </div>
    );
  if (!detail && p.id === "hotteok") return <HotteokPlace place={p} />;
  const market = p.id === "market";
  const heading = (
    <div className="tv-title">
      <h1>{p.name}</h1>
      <span className="tv-badge">{kind(p)}</span>
    </div>
  );
  const tip = p.guide ? (
    <Link to={market ? paths.guides : href.guide(p.guide)}>
      {p.tip} <LineIcon name="chevron-right" size={14} />
    </Link>
  ) : (
    p.tip
  );
  if (!detail)
    return (
      <div className="tv-summary" data-place={p.id}>
        <button className="tv-map-back" onClick={back} aria-label="닫기">
          <span>
            <LineIcon name="map-pin" size={20} />
            {title(p.area)} · {p.name}
          </span>
        </button>
        <section className="tv-sheet">
          <Link to={href.placeDetail(p.id)} state={state} aria-label={p.name + " 상세 보기"}>
            <span className="tv-handle" />
            {heading}
            <p>{market ? p.location : p.info}</p>
            <img className="tv-preview" src={p.banner ? asset(p.id + "-preview") : p.thumb} alt="" />
          </Link>
          {p.hours && (
            <div className="tv-hours">
              {!market && <h2>영업시간</h2>}
              {p.hours}
            </div>
          )}
          <h2>가는 법</h2>
          <p>{p.access ?? p.directions}</p>
          <h2>{p.guide ? "여기서 쓰는 팁" : "한 줄 설명"}</h2>
          <p>{p.guide ? tip : (p.summary ?? p.hint)}</p>
          <MapActions place={p} summary />
        </section>
      </div>
    );
  const details = [
    ["star", "왜 좋은지", p.reason ?? p.hint],
    ["pin", "가는 법", p.directions],
    ["clock", "영업시간", p.detailHours ?? p.hours],
    ["bulb", "여기서 쓰는 팁", tip],
  ] as const;
  return (
    <article className="tv-detail">
      <Cover area={p.area} place={p} />
      <div className="tv-surface">
        {heading}
        <p>{p.location ?? p.info}</p>
        <div className="tv-facts">
          {details.map(
            ([id, label, text]) =>
              text && (
                <div key={id}>
                  <img alt="" src={"/v8/travel/" + id + ".svg"} />
                  <div>
                    <h2>{label}</h2>
                    <p>{text}</p>
                  </div>
                </div>
              ),
          )}
        </div>
        <MapActions place={p} />
      </div>
    </article>
  );
}
