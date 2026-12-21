import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useGameStore } from "../store";
import { Header } from "../ui";
import { paths } from "../../shared/navigation/paths";
import { countries, flagOffset } from "./countries";

export function Switch({
  title,
  checked,
  toggle,
}: {
  title: string;
  checked: boolean;
  toggle: () => void;
}) {
  return (
    <button
      className="pr-switch"
      role="switch"
      type="button"
      aria-label={title}
      aria-checked={checked}
      onClick={toggle}
    />
  );
}

export function Nationality() {
  const { state, update } = useGameStore();
  const navigate = useNavigate();
  const { state: origin } = useLocation();
  const back = origin?.from === paths.emergency ? paths.emergency : paths.my;
  const [selected, select] = useState(state.country);
  const [query, search] = useState("");
  const q = query.trim().replaceAll(" ", "");
  const results = Object.entries(countries)
    .map(([key, names]) => ({
      key,
      names: names.filter((name) => q === key || name.replaceAll(" ", "").includes(q)),
    }))
    .filter((group) => group.names.length);
  return (
    <div className="pr-settings pr-country">
      <Header title="국적" back={back} />
      <p>긴급할 때 우리나라 대사관 번호를 보여줘요</p>
      <input
        type="search"
        aria-label="나라 검색"
        placeholder="나라 검색"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <div className="pr-countries" key={q}>
        {!results.length && <p role="status">검색 결과가 없어요</p>}
        {results.map(({ key, names }) => (
          <section key={key}>
            <h2>{key}</h2>
            {names.map((name) => (
              <button
                type="button"
                key={name}
                aria-pressed={selected === name}
                onClick={() => select(name)}
              >
                <span aria-hidden="true" style={{ backgroundPositionY: flagOffset[name] }} />
                {name}
              </button>
            ))}
          </section>
        ))}
      </div>
      <button
        className="v-btn"
        onClick={() => {
          update({ country: selected });
          if (window.history.state?.idx > 0) navigate(-1);
          else navigate(back, { replace: true });
        }}
      >
        저장
      </button>
    </div>
  );
}

export function Position() {
  const { state, update } = useGameStore();
  return (
    <div className="pr-settings pr-position">
      <Header title="위치" back={paths.my} />
      <div className="pr-location">
        <strong>위치</strong>
        <Switch
          title="위치"
          checked={state.location}
          toggle={() => update({ location: !state.location })}
        />
        <p>서울 지도에서 내 위치 보기</p>
      </div>
    </div>
  );
}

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
            국적: {state.country} ▾
          </Link>
        </div>
        {state.country === "미국" ? (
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
