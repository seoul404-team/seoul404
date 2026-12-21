import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";

export function Emergency() {
  const { state } = useGameStore();
  const numbers = [
    ["112", "경찰 · 통역 연결"],
    ["119", "화재 · 구급차 · 통역 연결"],
    ["1330", "관광 안내 · 통역 (한국관광공사)"],
    ["1345", "외국인 종합안내 · 체류 · 비자"],
  ];
  return (
    <div className="pr-emergency">
      <Link className="pr-shade" to={paths.my} replace aria-label="긴급 연락처 닫기" />
      <section className="pr-emergency-sheet">
        <h1>긴급 연락처</h1>
        {numbers.map(([number, label]) => (
          <div className="pr-number" key={number}>
            <strong>{number}</strong>
            {label}
          </div>
        ))}
        <div className="pr-embassy">
          <h2>내 나라 대사관</h2>
          <Link to={paths.nationality} state={{ from: paths.emergency }}>
            국적: {state.country || "미설정"} ▾
          </Link>
        </div>
        {!state.country ? (
          <p>국적을 선택해 주세요.</p>
        ) : state.country === "미국" ? (
          <p>
            <strong>주한 미국 대사관</strong>02-397-4114 · 24시간 긴급
          </p>
        ) : (
          <p>
            {state.country === "대한민국"
              ? "대한민국은 국내 공통 연락처를 이용해 주세요."
              : "아직 등록된 대사관 정보가 없어요."}
          </p>
        )}
        <small>시안용 예시입니다. 실제 전화는 연결되지 않습니다.</small>
      </section>
    </div>
  );
}
