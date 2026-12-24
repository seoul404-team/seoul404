import { myCopy } from "../data/copy";
import { countryName } from "../data/countryNames";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";

export function Emergency() {
  const { state } = useGameStore();
  const t = myCopy(state.language);
  const numbers = [
    ["112", t.police],
    ["119", t.fire],
    ["1330", t.travel],
    ["1345", t.visa],
  ];
  return (
    <div className="pr-emergency" lang={t.lang}>
      <Link className="pr-shade" to={paths.my} replace aria-label={t.close} />
      <section className="pr-emergency-sheet">
        <h1>{t.emergency}</h1>
        {numbers.map(([number, label]) => (
          <div className="pr-number" key={number}>
            <strong>{number}</strong>
            {label}
          </div>
        ))}
        <div className="pr-embassy">
          <h2>{t.myEmbassy}</h2>
          <Link to={paths.nationality} state={{ from: paths.emergency }}>
            {t.country}: {countryName(state.country, t.lang) || t.none} ▾
          </Link>
        </div>
        {!state.country ? (
          <p>{t.choose}</p>
        ) : state.country === "미국" ? (
          <p>
            <strong>{t.usa}</strong>02-397-4114 · {t.hours}
          </p>
        ) : (
          <p>
            {state.country === "대한민국"
              ? t.domestic
              : t.unknown}
          </p>
        )}
        <small>{t.notice}</small>
      </section>
    </div>
  );
}
