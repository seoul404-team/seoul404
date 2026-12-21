import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";
import { countries, flagOffset } from "../data/countries";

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
        disabled={!selected}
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
