import { LineIcon } from "../../../shared/ui/LineIcon";
import { useEffect, useRef, useState } from "react";
import { embassyPhone, fetchEmbassyPhone, hasFreshEmbassyPhone } from "../api/embassyContacts";
import { myCopy } from "../data/copy";
import { countryCode, countryName } from "../data/countryNames";
import { Link, useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";
import { Dialog } from "../../../shared/ui/Dialog";
import { Nationality } from "../pages/Nationality";

export function EmergencyButton({ label, iconOnly = false }: { label: string; iconOnly?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const owner = iconOnly ? "list" : "detail";
  const open = location.state?.emergencyOwner === owner;
  function show() {
    navigate(location.pathname + location.search + location.hash, {
      state: { ...location.state, emergencyOwner: owner, guideOverlayKey: location.key },
    });
  }
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const button = trigger.current;
    return () => button?.focus({ preventScroll: true });
  }, [open]);
  return <>
    <button ref={trigger} type="button" className={iconOnly ? undefined : "v-btn"}
      aria-label={label} aria-haspopup="dialog" onClick={show}>
      {!iconOnly && label}
    </button>
    {open && <Emergency onClose={() => navigate(-1)} />}
  </>;
}

export function Emergency({ onClose }: { onClose?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const choosing = !!onClose && location.state?.choosingCountry === true;
  function closePanel() {
    if (location.state?.from === paths.my) navigate(-1);
    else navigate(paths.my, { replace: true });
  }
  const { state } = useGameStore();
  const t = myCopy(state.language);
  const code = countryCode(state.country);
  const domestic = code === "KR";
  const groups = [
    { title: t.emergencyServices, numbers: [["112", t.police], ["119", t.fire]] },
    { title: t.advice, numbers: [["1330", t.travel], ["1345", t.visa]] },
  ];
  const nationality = <>{t.country}: {countryName(state.country, t.lang) || t.none} <LineIcon name="chevron-down" size={16} /></>;
  const content = (
    <section className="pr-emergency-sheet" lang={t.lang}>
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
        {onClose ? (
          <button type="button" onClick={() => navigate(location.pathname + location.search + location.hash, {
            state: { ...location.state, choosingCountry: true },
          })}>
            {nationality}
          </button>
        ) : (
          <Link to={paths.nationality} state={{ from: paths.emergency }}>
            {nationality}
          </Link>
        )}
      </div>
      {domestic ? (
        <p role="status"><strong>{t.travel}</strong><span>1330</span></p>
      ) : code ? (
        <Embassy key={code} code={code} country={state.country} copy={t} />
      ) : <p>{t.choose}</p>}
    </section>
  );
  return (
    <Dialog
      label={choosing ? t.country : t.emergency}
      closeLabel={t.close}
      close={onClose ?? closePanel}
    >
      {choosing ? <Nationality onClose={onClose} /> : content}
    </Dialog>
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
