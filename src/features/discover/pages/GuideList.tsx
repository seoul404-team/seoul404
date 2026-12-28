import { guideCopy } from "../data/guideCopy";
import { useGameStore } from "../../progress";
import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { areas, title } from "../../places";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { popoTheme } from "../../../shared/assets/popo";
import { guides } from "../data/guides";

const searchText = (value: string) => value.replaceAll("\u2009", "").toLowerCase();

export function GuideList({ background = false }: { background?: boolean }) {
  const { language, color } = useGameStore().state;
  const { lang, tr } = guideCopy(language);
  const { state } = useLocation();
  const navigate = useNavigate();
  const article = useRef<HTMLElement>(null);
  const listState = state?.guideList ?? state;
  const area = areas.includes(listState?.area) ? listState.area as string : undefined;
  const namsan = !area || area === "namsan";
  const picks = [
    ["cash", "시장에서 현금 내기", "guide-cash-3", area === "mangwon" ? "망원시장 3분" : namsan ? "해방촌 신흥시장 8분" : "시장 3분"],
    ["subway", "지하철 타기", "guide-subway-1", area === "mangwon" ? "망원역 5분" : namsan ? "명동역 10분" : "지하철역 5분"],
    ["kiosk", "키오스크로 주문하기", "guide-kiosk-1", "근처 식당 2분"],
  ];
  const first = area === "gangnam" || area === "seongsu" ? "kiosk" : area === "namsan" ? "subway" : "cash";
  picks.sort(([a], [b]) => Number(b === first) - Number(a === first));
  const type = listState?.type ?? "전체";
  const query: string = listState?.query ?? "";
  const guideList = { area, type, query };
  const guideScroll = state?.guideScroll;

  useLayoutEffect(() => {
    if (!background || !guideScroll) return;
    const list = article.current;
    const strip = list?.querySelector<HTMLElement>(".tv-picks");
    if (list?.parentElement) list.parentElement.scrollTop = guideScroll.top;
    if (strip) strip.scrollLeft = guideScroll.left;
  }, [background, guideScroll]);

  function openGuide(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const list = article.current;
    navigate(href.guide(id), { state: {
      guideList,
      guideScroll: {
        top: list?.closest("main")?.scrollTop ?? 0,
        left: list?.querySelector(".tv-picks")?.scrollLeft ?? 0,
      },
    } });
  }
  const search = (patch: { query?: string; type?: string }) => {
    navigate(paths.guides, { replace: true, state: { area, type, query, ...patch } });
  };
  const list = guides.filter(
    (g) =>
      (type === "전체" || type === g.type) &&
      searchText([g.title, g.label, g.type, g.tip, ...g.steps.flat()].flatMap(value => [value, tr(value)]).join(" ")).includes(searchText(query.trim())),
  );
  return (
    <article lang={lang} ref={article} className="tv-guides" aria-hidden={background || undefined}>
      <h1>{tr("여행 가이드")}</h1>
      <label>
        <LineIcon name="search" />
        <input
          type="search"
          value={query}
          onChange={(e) => search({ query: e.target.value })}
          placeholder={tr("무엇이 필요하세요?  예) 환불, 화장실")}
          aria-label={tr("가이드 검색")}
        />
      </label>
      <p className="tv-guide-pick-label">
        <strong style={popoTheme(color)}>
          <span aria-hidden="true" className="tv-guide-pin" />
          {tr(title(area ?? "namsan"))} {tr("추천 가이드")}
        </strong>
        {tr("여기서 필요한 가이드예요")}
      </p>
      <HorizontalScroll className="tv-picks" data-tour="guide-picks" data-restore-scroll="guide-picks" role="navigation" aria-label={tr("동네 추천 가이드")}>
        {picks.map(([id, label, image, caption]) => (
          <Link key={id} to={href.guide(id)} state={{ guideList }} onClick={event => openGuide(event, id)}>
            <img src={`/v8/confirmed/${image}.webp`} alt="" loading="lazy" />
            <strong>{tr(label)}</strong><small>{tr(caption)}</small>
          </Link>
        ))}
      </HorizontalScroll>
      <nav className="tv-filters" aria-label={tr("가이드 분류")}>
        {["전체", "교통", "식당", "결제", "문화", "긴급"].map((t) => (
          <button key={t} aria-pressed={t === type} onClick={() => search({ type: t })}>
            {tr(t)}
          </button>
        ))}
      </nav>
      {list.map((g, i) => (
        <Link key={g.id} data-tour={i ? undefined : "guide-item"} className="tv-guide-item" to={href.guide(g.id)} state={{ guideList }} onClick={event => openGuide(event, g.id)}>
          <span className="tv-guide-icon" aria-hidden="true">
            {["metro", "kiosk", "cash", "taxi", "store", "emergency", "subway"].includes(g.id)
              ? <img src={`/v8/confirmed/guide-icon-${g.id === "subway" ? "metro" : g.id}.webp`} alt="" loading="lazy" />
              : ["sim", "tax"].includes(g.id) ? <img className="tv-extra-icon" src={"/v8/discovery/"+g.id+".svg"} alt="" /> : <LineIcon name="map-pin" />}
          </span>
          <div>
            <strong>{tr(g.label)}</strong>
            <p>{g.id === "emergency" ? tr("약국 · 병원") : g.steps.length + tr("스텝")}</p>
          </div>
        </Link>
      ))}
      {!list.length && (
        <div className="tv-empty">
          <p>{tr("일치하는 가이드가 없어요")}</p>
          <button className="v-btn soft" onClick={() => search({ query: "", type: "전체" })}>
            {tr("전체 가이드 보기")}
          </button>
        </div>
      )}
    </article>
  );
}
