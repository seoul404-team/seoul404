import { Link, useLocation, useNavigate } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { guides } from "../data/guides";

export function GuideList() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const type = state?.type ?? "전체";
  const query: string = state?.query ?? "";
  const search = (patch: { query?: string; type?: string }) => {
    navigate(paths.guides, { replace: true, state: { type, query, ...patch } });
  };
  const list = guides.filter(
    (g) =>
      (type === "전체" || type === g.type) &&
      [g.title, g.label, g.type, g.tip, ...g.steps.flat()].join(" ").includes(query.trim()),
  );
  return (
    <article className="tv-guides">
      <Header title="" back={paths.discover} />
      <h1>여행 가이드</h1>
      <label>
        <LineIcon name="search" />
        <input
          type="search"
          value={query}
          onChange={(e) => search({ query: e.target.value })}
          placeholder="무엇이 필요하세요?  예) 환불, 화장실"
          aria-label="가이드 검색"
        />
      </label>
      <div className="tv-picks">
        <Link to={href.guide("cash")}>
          <small>지금 망원동에 있어요</small>시장에서
          <br />
          현금 내는 법
          <LineIcon name="chevron-right" size={20} />
        </Link>
        <Link to={href.guide("metro")}>
          <small>이동할 때 필요해요</small>교통카드
          <br />
          사고 충전하기
          <LineIcon name="chevron-right" size={20} />
        </Link>
      </div>
      <nav className="tv-filters" aria-label="가이드 분류">
        {["전체", "교통", "식당", "결제", "문화", "긴급"].map((t) => (
          <button key={t} aria-pressed={t === type} onClick={() => search({ type: t })}>
            {t}
          </button>
        ))}
      </nav>
      {list.map((g) => (
        <Link key={g.id} className="tv-guide-item" to={href.guide(g.id)}>
          <span className="tv-guide-icon" aria-hidden="true">
            {g.id === "store" && <LineIcon name="store" />}
            {g.id === "emergency" && <LineIcon name="pill" />}
          </span>
          <div>
            <strong>{g.label}</strong>
            <p>{g.id === "emergency" ? "약국 · 병원" : g.steps.length + "step"}</p>
          </div>
        </Link>
      ))}
      {!list.length && (
        <div className="tv-empty">
          <p>일치하는 가이드가 없어요</p>
          <button className="v-btn soft" onClick={() => search({ query: "", type: "전체" })}>
            전체 가이드 보기
          </button>
        </div>
      )}
    </article>
  );
}
