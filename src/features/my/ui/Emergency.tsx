import { LineIcon } from "../../../shared/ui/LineIcon";
import { useEffect, useState } from "react";
import { embassyPhone, fetchEmbassyPhone, hasFreshEmbassyPhone } from "../api/embassyContacts";
import { myCopy } from "../data/copy";
import { countryCode, countryName } from "../data/countryNames";
import { Link, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";

export function Emergency() {
  const navigate = useNavigate();
  const { state } = useGameStore();
  const t = myCopy(state.language);
  const code = countryCode(state.country);
  const domestic = code === "KR";
  const groups = [
    { title: t.emergencyServices, numbers: [["112", t.police], ["119", t.fire]] },
    { title: t.advice, numbers: [["1330", t.travel], ["1345", t.visa]] },
  ];
  return (
    <div className="pr-emergency" lang={t.lang}>
      <Link className="pr-shade" to={paths.my} replace aria-hidden="true" tabIndex={-1} />
      <section className="pr-emergency-sheet">
        <button
          type="button"
          className="rm-handle"
          aria-label={t.close}
          onClick={() => navigate(paths.my, { replace: true })}
        />
        <h1>{t.emergency}</h1>
        {groups.map(({ title, numbers }) => (
          <section key={title} aria-label={title}>
            <h2>{title}</h2>
            {numbers.map(([number, label]) => (
              <div className="pr-number" key={number}>
                <strong>{number}</strong>
                <span>{label}</span>
                <a href={`tel:${number}`} aria-label={`${t.openPhone} · ${number} · ${label}`} />
              </div>
            ))}
          </section>
        ))}
        <div className="pr-embassy">
          <h2>{domestic ? t.advice : t.myEmbassy}</h2>
          <Link to={paths.nationality} state={{ from: paths.emergency }}>
            {t.country}: {countryName(state.country, t.lang) || t.none} <LineIcon name="chevron-down" size={16} />
          </Link>
        </div>
        {domestic ? (
          <p role="status"><strong>{t.travel}</strong><span>1330</span></p>
        ) : code ? (
          <Embassy key={code} code={code} country={state.country} copy={t} />
        ) : <p>{t.choose}</p>}
      </section>
    </div>
  );
}

function Embassy({ code, country, copy }: { code: string; country: string; copy: ReturnType<typeof myCopy> }) {
  const [phone, setPhone] = useState(() => embassyPhone(code));
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (hasFreshEmbassyPhone(code)) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetchEmbassyPhone(code, signal).then(
      number => { if (!signal.aborted) setPhone(number); },
      () => { if (!signal.aborted) setFailed(true); },
    );
    return () => controller.abort();
  }, [code, attempt]);

  const error = failed && (
    <p>
      {copy.embassyError}
      <button type="button" className="v-retry" onClick={() => {
        setFailed(false);
        retry(value => value + 1);
      }}>{copy.retry}</button>
    </p>
  );
  return (
    <div role="status">
      {error}
      <p>
        <strong>{countryName(country, copy.lang)}</strong>
        <span>{copy.main} · {phone}</span>
      </p>
    </div>
  );
}
