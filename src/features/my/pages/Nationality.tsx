import { LineIcon } from "../../../shared/ui/LineIcon";
import { myCopy } from "../data/copy";
import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";
import { countryGroups, countryName } from "../data/countryNames";
import { flagOffset } from "../data/countries";

export function Nationality({ onClose }: { onClose?: () => void }) {
  const { state, update } = useGameStore();
  const t = myCopy(state.language);
  const navigate = useNavigate();
  const { state: origin } = useLocation();
  const back = origin?.from === paths.emergency ? paths.emergency : paths.my;
  const [selected, select] = useState(state.country);
  const [query, search] = useState("");
  const normalize = (value: string) => value.toLowerCase().replace(/\s/g, "");
  const q = normalize(query);
  const groups = useMemo(() => countryGroups(t.lang), [t.lang]);
  const results = Object.entries(groups)
    .map(([key, names]) => ({
      key,
      names: names.filter((name) =>
        q === key || normalize(name).includes(q) || normalize(countryName(name, t.lang)).includes(q),
      ),
    }))
    .filter((group) => group.names.length);
  return (
    <div lang={t.lang} className="pr-settings pr-country">
      <Header backLabel={t.back} title={t.country} back={back} onBack={onClose} />
      <p>{t.countryHint}</p>
      <label>
        <LineIcon name="search" />
        <input
          type="search"
          aria-label={t.search}
          placeholder={t.search}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="pr-countries" key={q}>
        {!results.length && <p role="status">{t.empty}</p>}
        {results.map(({ key, names }) => (
          <section key={key}>
            {key && <h2>{key}</h2>}
            {names.map((name) => (
              <button
                type="button"
                key={name}
                aria-pressed={selected === name}
                onClick={() => select(name)}
              >
                <span aria-hidden="true" style={{ backgroundPositionY: flagOffset[name] }} />
                {countryName(name, t.lang)}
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
          if (onClose) onClose();
          else if (window.history.state?.idx > 0) navigate(-1);
          else navigate(back, { replace: true });
        }}
      >
        {t.save}
      </button>
    </div>
  );
}
