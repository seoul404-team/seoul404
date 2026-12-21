import { Link, useLocation, useNavigate, useParams } from "react-router";
import { paths, href } from "../../shared/navigation/paths";
import { Header, Missing } from "../ui";

type GuideData = {
  id: string;
  label: string;
  title: string;
  type: string;
  steps: [string, string][];
  tip: string;
  placeholder?: string;
};

const guides: GuideData[] = [
  {
    id: "metro",
    label: "교통카드 사기",
    title: "일회용 교통카드 사기",
    type: "교통",
    steps: [
      ["발매기에서 언어 고르기", "화면에서 내 언어를 눌러요"],
      ["'1회용 교통카드' 누르기", "충전 말고 1회용을 골라요"],
      ["내릴 역 고르기", "역 이름이나 노선도로 찾아요"],
      ["돈 넣고 카드 받기", "요금에 보증금이 더해져요"],
      ["내린 역에서 보증금 받기", "환급기에 카드를 넣어요"],
    ],
    tip: "카드는 들어갈 때와 나올 때 모두 찍어요.",
    placeholder: "환급기",
  },
  {
    id: "kiosk",
    label: "키오스크 주문",
    title: "키오스크로 주문하기",
    type: "식당",
    steps: [
      ["언어 바꾸기", "모서리의 언어 버튼을 찾아요"],
      ["매장 / 포장 고르기", "먹고 가면 '매장'이에요"],
      ["메뉴 담기", "옵션을 고르고 '담기'를 눌러요"],
      ["결제하기", "카드를 끝까지 넣고 기다려요"],
      ["번호표 받기", "번호가 불리면 받으러 가요"],
    ],
    tip: "현금을 안 받는 키오스크도 있어요. 그럴 땐 직원에게 말해요.",
    placeholder: "번호표",
  },
  {
    id: "cash",
    label: "계산하기",
    title: "시장에서 현금 내는 법",
    type: "결제",
    steps: [
      ["가격 묻기", "얼마예요?"],
      ["현금 건네기", "현금으로 계산할게요."],
      ["거스름돈 확인하기", "영수증도 부탁드려요."],
    ],
    tip: "교환이나 환불이 필요할 때를 위해 영수증을 챙겨요.",
  },
  {
    id: "taxi",
    label: "택시 타기",
    title: "택시 타기",
    type: "교통",
    steps: [
      ["목적지 준비하기", "가려는 곳의 주소를 찾아요"],
      ["주소 보여주기", "여기로 가 주세요."],
      ["계산하기", "카드로 결제할게요."],
    ],
    tip: "내리기 전에 소지품을 확인해요.",
  },
  {
    id: "store",
    label: "편의점",
    title: "편의점 이용하기",
    type: "문화",
    steps: [
      ["물건 고르기", "계산대로 가져가요"],
      ["봉투 요청하기", "봉투 한 장 주세요."],
    ],
    tip: "봉투는 따로 계산할 수 있어요.",
  },
  {
    id: "emergency",
    label: "아플 때",
    title: "아플 때",
    type: "긴급",
    steps: [
      ["도움 요청하기", "가까운 약국이 어디예요?"],
      ["병원 찾기", "병원에 가고 싶어요."],
    ],
    tip: "필요한 문장을 화면으로 보여주세요.",
  },
  {
    id: "restroom",
    label: "화장실 찾기",
    title: "화장실 찾기",
    type: "문화",
    steps: [
      ["위치 묻기", "화장실이 어디예요?"],
      ["이용 방법 묻기", "비밀번호가 있나요?"],
    ],
    tip: "지하철역 안에서는 화장실 표지를 따라가세요.",
  },
];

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
        </Link>
        <Link to={href.guide("metro")}>
          <small>이동할 때 필요해요</small>교통카드
          <br />
          사고 충전하기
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

export function Guide() {
  const { guideId } = useParams();
  const data = guides.find((g) => g.id === guideId);
  if (!data) return <Missing />;
  return (
    <article className="tv-guide">
      <Header title="" back={paths.guides} />
      <h1>{data.title}</h1>
      <p>
        {data.type} · {data.steps.length}스텝
      </p>
      {data.steps.map(([title, caption], i) => (
        <section className="tv-step" key={title}>
          {data.placeholder &&
            (i < 4 ? (
              <img src={"/v8/travel/" + data.id + (i + 1) + ".png"} alt="" />
            ) : (
              <span>{data.placeholder}</span>
            ))}
          <div>
            <strong>
              {i + 1}. {title}
            </strong>
            <p>{caption}</p>
          </div>
        </section>
      ))}
      <aside>{data.tip}</aside>
      {data.id === "emergency" && (
        <Link style={{ marginTop: 20 }} className="v-btn" to={paths.emergency}>
          긴급 연락처
        </Link>
      )}
    </article>
  );
}
