import { GuideIcon } from "../ui/GuideIcon";
import { EmptyPopo } from "../../../shared/ui/EmptyPopo";
import { guideCopy } from "../data/guideCopy";
import { useGameStore } from "../../progress";
import { EmergencyButton } from "../../my";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { Pagination } from "../../places";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { guides } from "../data/guides";
import { recentGuides } from "../data/recentGuides";
import { closeOnEscape } from "../../../shared/ui/Dialog";

const pageSize = 7;
const shortcuts = [["restroom", "화장실"], ["topup", "교통카드 충전"], ["lost", "분실물"], ["pharmacy", "약국"]];
const summaries: Record<string, string> = {
  metro: "일회용 승차권 발급", kiosk: "메뉴 선택부터 결제까지", cash: "가격 확인과 거스름돈 받기",
  subway: "노선 방향과 개찰구 이용", taxi: "목적지 전달과 요금 결제", store: "행사 상품과 할인 금액",
  emergency: "병원 검색과 진료 접수", sim: "데이터 회선과 무선 인터넷", tax: "즉시 환급과 환급 전표", restroom: "개찰구 안팎 확인",
  bus: "정류장·전광판부터 하차 태그까지", transfer: "시간 제한과 같은 노선 예외", topup: "충전기 사용과 잔액 확인",
  waiting: "대기번호와 해외 전화번호", lost: "경찰민원24와 방문 신고", pharmacy: "야간·휴일 영업 확인", ambulance: "119에 위치 알리기",
};

const picks = [
  ["cash", "시장에서 현금 내기", "guide-cash-3"],
  ["subway", "지하철 타기", "guide-subway-1"],
  ["kiosk", "키오스크로 주문하기", "guide-kiosk-1"],
];

const keywords = ["화장실", "환불", "교통카드", "약국", "와이파이"];

const searchText = (value: string) => value.replaceAll("\u2009", "").toLowerCase();

export function GuideList({ background = false }: { background?: boolean }) {
  const { language, color } = useGameStore().state;
  const { lang, tr } = guideCopy(language);
  const { state } = useLocation();
  const navigate = useNavigate();
  const article = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listState = state?.guideList ?? state;
  const type = listState?.type ?? "전체";
  const query: string = listState?.query ?? "";
  // 방문 기록은 한 박자 늦게 돌아온다. 입력창이 그 값을 따르면 한글 조합이 끊겨 글자가 겹친다.
  const [text, setText] = useState(query);
  useEffect(() => {
    if (!state?.typed) setText(query);
  }, [state, query]);
  const [searching, setSearching] = useState(false);
  const suggesting = searching && !text.trim();
  const recent = suggesting ? recentGuides() : [];
  const closeSearch = () => {
    setSearching(false);
    input.current?.blur();
  };
  const list = guides.filter(
    (g) =>
      (type === "전체" || type === g.type) &&
      searchText([g.title, g.label, g.type, g.tip, g.phrase ?? "", summaries[g.id] ?? "", ...g.steps.flat()].flatMap(value => [value, tr(value)]).join(" ")).includes(searchText(query.trim())),
  );
  const total = Math.max(1, Math.ceil(list.length / pageSize));
  const page = Number.isInteger(listState?.page) ? Math.min(total, Math.max(1, listState.page)) : 1;
  const guideList = { type, query, page };
  const guideScroll = state?.guideScroll;

  useLayoutEffect(() => {
    if (!background || !guideScroll) return;
    const list = article.current;
    const strip = list?.querySelector<HTMLElement>(".tv-picks");
    if (list?.parentElement) list.parentElement.scrollTop = guideScroll.top;
    if (strip) strip.scrollLeft = guideScroll.left;
  }, [background, guideScroll]);

  // 페이지 번호를 누르면 목록의 처음부터 보여 준다.
  const heading = useRef<HTMLHeadingElement>(null);
  const turned = state?.turned === true;
  useEffect(() => {
    if (turned) heading.current?.scrollIntoView?.({ block: "start" });
  }, [turned, page]);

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
  const search = (patch: { query?: string; type?: string; typed?: boolean }) => {
    navigate(paths.guides, { replace: true, state: { type, query: text, discoveryOrigin: state?.discoveryOrigin, ...patch } });
  };
  return (
    <article lang={lang} ref={article} className="tv-guides" aria-hidden={background || undefined}
      data-searching={suggesting || undefined} onKeyDown={suggesting ? closeOnEscape(closeSearch) : undefined}>
      <header className="tv-guide-header">
        <h1>{tr("여행 가이드")}</h1>
        <EmergencyButton label={tr("긴급 연락처")} iconOnly />
      </header>
      <div className="tv-guide-search">
        <label>
          <LineIcon name="search" />
          <input
            ref={input}
            type="search"
            value={text}
            onFocus={() => setSearching(true)}
            onClick={() => setSearching(true)}
            onChange={(e) => {
              setSearching(true);
              setText(e.target.value);
              search({ query: e.target.value, typed: true });
            }}
            placeholder={tr("무엇이 필요하세요?  예) 환불, 화장실")}
            aria-label={tr("가이드 검색")}
          />
        </label>
        {text && <button type="button" aria-label={tr("검색어 지우기")} onClick={() => {
          setText("");
          search({ query: "" });
          input.current?.focus();
        }}><LineIcon name="close" /></button>}
        {suggesting && <button type="button" aria-label={tr("검색 닫기")} onClick={closeSearch}><LineIcon name="close" /></button>}
        {suggesting && <div className="tv-guide-suggestions" role="region" aria-label={tr(recent.length ? "최근 본 가이드" : "추천 키워드")}>
          {recent.length > 0 && <h2>{tr("최근 본 가이드")}</h2>}
          {recent.map(g => <Link key={g.id} to={href.guide(g.id)} state={{ guideList }} onClick={event => openGuide(event, g.id)}>
            <GuideIcon id={g.id === "subway" ? "metro" : g.id} type={g.type} />{tr(g.label)}
          </Link>)}
          {!recent.length && keywords.map((word, i) => <button key={word} type="button" onClick={() => {
            setText(tr(word));
            search({ query: tr(word) });
            closeSearch();
          }}><b aria-hidden="true">{i + 1}</b>{tr(word)}</button>)}
        </div>}
      </div>
      {suggesting && <div className="tv-guide-veil" onClick={closeSearch} />}
      {!query.trim() && <>
      <h2>{tr("추천 가이드")}</h2>
      <HorizontalScroll className="tv-picks" data-tour="guide-picks" data-restore-scroll="guide-picks"
        role="navigation" aria-label={tr("추천 가이드")} wheel="gesture">
        {picks.map(([id, label, image]) => (
          <Link key={id} to={href.guide(id)} state={{ guideList }} onClick={event => openGuide(event, id)}>
            <img src={`/v8/confirmed/${image}.webp`} alt="" loading="lazy" />
            <strong>{tr(label)}</strong>{" "}<small>{tr(summaries[id])}</small>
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
      <h2 ref={heading} className="tv-guide-all">{tr(query.trim() ? "검색 결과" : type + " 가이드")} <small>{list.length}</small></h2>
      <nav className="tv-filters" aria-label={tr("가이드 분류")}>
        {["전체", "교통", "식당", "쇼핑·결제", "생활", "긴급"].map((t) => (
          <button key={t} aria-pressed={t === type} onClick={() => search({ type: t })}>
            {tr(t)}
          </button>
        ))}
      </nav>
      {list.slice((page - 1) * pageSize, page * pageSize).map((g, i) => (
        <Link key={g.id} data-tour={i ? undefined : "guide-item"} className="tv-guide-item" to={href.guide(g.id)} state={{ guideList }} onClick={event => openGuide(event, g.id)}>
          <span className="tv-guide-icon" aria-hidden="true">
            <GuideIcon id={g.id === "subway" ? "metro" : g.id} type={g.type} />
          </span>
          <div>
            <strong>{tr(g.label)}</strong>
            <p>{tr(summaries[g.id] ?? g.steps[0][1])}</p>
          </div>
          <LineIcon name="chevron-right" size={16} />
        </Link>
      ))}
      <Pagination page={page} total={total}
        state={next => ({ type, query, page: next, discoveryOrigin: state?.discoveryOrigin, turned: true })} />
      {!list.length && (
        <EmptyPopo kind="guides" color={color} title={tr("일치하는 가이드가 없어요")}
          hint={tr("검색어를 줄이거나 다른 분류를 선택해 보세요.")} />
      )}
    </article>
  );
}
