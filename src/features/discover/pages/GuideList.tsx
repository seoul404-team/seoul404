import { Dialog } from "../../../shared/ui/Dialog";
import { GuideIcon } from "../ui/GuideIcon";
import { guideCopy } from "../data/guideCopy";
import { useGameStore } from "../../progress";
import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { areas, title } from "../../places";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { popoTheme } from "../../../shared/assets/popo";
import { guides } from "../data/guides";

const shortcuts = [["restroom", "화장실"], ["topup", "교통카드 충전"], ["lost", "분실물"], ["pharmacy", "약국"]];
const summaries: Record<string, string> = {
  metro: "일회용 승차권 발급", kiosk: "메뉴 선택부터 결제까지", cash: "가격 확인과 거스름돈 받기",
  subway: "노선 방향과 개찰구 이용", taxi: "목적지 전달과 요금 결제", store: "행사 상품과 할인 금액",
  emergency: "병원 검색과 진료 접수", sim: "데이터 회선과 무선 인터넷", tax: "즉시 환급과 환급 전표", restroom: "개찰구 안팎 확인",
  bus: "정류장·전광판부터 하차 태그까지", transfer: "시간 제한과 같은 노선 예외", topup: "충전기 사용과 잔액 확인",
  waiting: "대기번호와 해외 전화번호", lost: "경찰민원24와 방문 신고", pharmacy: "야간·휴일 영업 확인", ambulance: "119에 위치 알리기",
};

const nearbyTips: Record<string, [string, string]> = {
  namsan: ["해방촌 신흥시장", "명동역"],
  mangwon: ["망원시장", "망원역"],
};

const searchText = (value: string) => value.replaceAll("\u2009", "").toLowerCase();

export function GuideList({ background = false }: { background?: boolean }) {
  const { language, color } = useGameStore().state;
  const { lang, tr, back: backLabel } = guideCopy(language);
  const { state } = useLocation();
  const navigate = useNavigate();
  const [choosingArea, setChoosingArea] = useState(false);
  const article = useRef<HTMLElement>(null);
  const listState = state?.guideList ?? state;
  const area = areas.includes(listState?.area) ? listState.area as string : "namsan";
  const [market, station] = nearbyTips[area] ?? ["시장", "지하철역"];
  const cash = ["cash", "시장에서 현금 내기", "guide-cash-3", market];
  const subway = ["subway", "지하철 타기", "guide-subway-1", station];
  const kiosk = ["kiosk", "키오스크로 주문하기", "guide-kiosk-1", "메뉴 선택부터 결제까지"];
  const picks = area === "gangnam" || area === "seongsu" ? [kiosk, cash, subway] : [cash, subway, kiosk];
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
  const search = (patch: { area?: string; query?: string; type?: string }) => {
    navigate(paths.guides, { replace: true, state: { area, type, query, ...patch } });
  };
  const list = guides.filter(
    (g) =>
      (type === "전체" || type === g.type) &&
      searchText([g.title, g.label, g.type, g.tip, g.phrase ?? "", summaries[g.id] ?? "", ...g.steps.flat()].flatMap(value => [value, tr(value)]).join(" ")).includes(searchText(query.trim())),
  );
  return (
    <article lang={lang} ref={article} className="tv-guides" aria-hidden={background || undefined}>
      <header className="tv-guide-header">
        <h1>{tr("여행 가이드")}</h1>
        <Link to={paths.emergency} aria-label={tr("긴급 연락처")} />
      </header>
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
      {!query.trim() && <>
      <button type="button" className="tv-guide-pick-label" aria-haspopup="dialog" onClick={() => setChoosingArea(true)}>
        <strong style={popoTheme(color)}>
          <span aria-hidden="true" className="tv-guide-pin" />
          {tr(title(area))} {tr("추천 가이드")}
        </strong>
      </button>
      {choosingArea && (
        <Dialog label={tr("추천 지역 선택")} closeLabel={backLabel} close={() => setChoosingArea(false)}>
          <h2>{tr("추천 지역 선택")}</h2>
          <div className="tv-area-options" style={popoTheme(color)}>
            {areas.map(key => (
              <button type="button" key={key} aria-pressed={area === key} onClick={() => {
                setChoosingArea(false);
                if (area !== key) search({ area: key });
              }}>
                <LineIcon name="map-pin" size={18} />{tr(title(key))}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      <HorizontalScroll key={area} className="tv-picks" data-tour="guide-picks" data-restore-scroll="guide-picks" role="navigation" aria-label={tr("동네 추천 가이드")}>
        {picks.map(([id, label, image, caption]) => (
          <Link key={id} to={href.guide(id)} state={{ guideList }} onClick={event => openGuide(event, id)}>
            <img src={`/v8/confirmed/${image}.webp`} alt="" loading="lazy" />
            <strong>{tr(label)}</strong>{" "}<small>{tr(caption)}</small>
          </Link>
        ))}
      </HorizontalScroll>
      <h2>{tr("지금 바로 필요한 도움")}</h2>
      <div className="tv-help">
        {shortcuts.map(([id, label]) => (
          <Link key={id} to={href.guide(id)} state={{ guideList }} onClick={event => openGuide(event, id)}>
            <span><GuideIcon id={id} /></span>{tr(label)}
          </Link>
        ))}
      </div>
      </>}
      <h2>{tr(query.trim() ? "검색 결과" : "전체 가이드")} <small>{list.length}</small></h2>
      <nav className="tv-filters" aria-label={tr("가이드 분류")}>
        {["전체", "교통", "식당", "쇼핑·결제", "생활", "긴급"].map((t) => (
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
              : ["sim", "tax"].includes(g.id) ? <img className="tv-extra-icon" src={"/v8/discovery/"+g.id+".svg"} alt="" /> : <GuideIcon id={g.id} type={g.type} />}
          </span>
          <div>
            <strong>{tr(g.label)}</strong>
            <p><span>{tr(summaries[g.id] ?? g.steps[0][1])}</span> · {g.steps.length}{tr("스텝")}</p>
          </div>
          <LineIcon name="chevron-right" size={16} />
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
