import { useEffect, useState } from "react";
import { embassyContacts, fetchEmbassyContacts, hasFreshEmbassyContacts, type EmbassyContact } from "../api/embassyContacts";
import { myCopy } from "../data/copy";
import { countryCode, countryName } from "../data/countryNames";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";

export function Emergency() {
  const { state } = useGameStore();
  const t = myCopy(state.language);
  const groups = [
    { title: t.emergencyServices, numbers: [["112", t.police], ["119", t.fire]] },
    { title: t.advice, numbers: [["1330", t.travel], ["1345", t.visa]] },
  ];
  return (
    <div className="pr-emergency" lang={t.lang}>
      <Link className="pr-shade" to={paths.my} replace aria-hidden="true" tabIndex={-1} />
      <section className="pr-emergency-sheet">
        <Link className="rm-handle" to={paths.my} replace aria-label={t.close} />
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
          <h2>{t.myEmbassy}</h2>
          <Link to={paths.nationality} state={{ from: paths.emergency }}>
            {t.country}: {countryName(state.country, t.lang) || t.none} ▾
          </Link>
        </div>
        {state.country
          ? <Embassy key={state.country} country={state.country} copy={t} />
          : <p>{t.choose}</p>}
      </section>
    </div>
  );
}

function translated(values: Record<string, string> | null, lang: string) {
  if (!values) return "";
  const choices = [values[lang], values[lang.split("-")[0]], values.ko, values.en, ...Object.values(values)];
  return choices.find(value => value?.trim()) ?? "";
}

function contactLabel(contact: EmbassyContact, copy: ReturnType<typeof myCopy>) {
  if (contact.channel === "WhatsApp") return "WhatsApp";
  if (contact.purpose === "main") return copy.main;
  if (contact.contact_type === "대표번호 겸용") return copy.sharedNumber;
  if (contact.contact_type === "본국 긴급센터") return copy.homeCenter;
  if (contact.contact_type === "영사부 당직 연결") return copy.duty;
  return copy.urgent;
}

function Embassy({ country, copy }: { country: string; copy: ReturnType<typeof myCopy> }) {
  const code = countryCode(country);
  const [contacts, setContacts] = useState(() => code ? embassyContacts(code) : undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (!code || code === "KR" || hasFreshEmbassyContacts(code)) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetchEmbassyContacts(code, signal).then(
      rows => { if (!signal.aborted) setContacts(rows); },
      () => { if (!signal.aborted) setFailed(true); },
    );
    return () => controller.abort();
  }, [code, attempt]);

  if (!code) return <p>{copy.choose}</p>;
  if (code === "KR") return <p role="status">{copy.domestic}</p>;
  const error = failed && (
    <p>
      {copy.embassyError}
      <button type="button" onClick={() => {
        setFailed(false);
        retry(value => value + 1);
      }}>{copy.retry}</button>
    </p>
  );
  if (!contacts?.length) {
    return <div role="status">{error || <p>{contacts ? copy.unknown : copy.loadingEmbassy}</p>}</div>;
  }
  return (
    <div role="status">
      {error}
      {contacts.map((contact, index) => {
        if (contact.purpose === "main" && contacts.some(other =>
          other.contact_type === "대표번호 겸용" && other.phone === contact.phone
        )) return null;
        const hours = translated(contact.hours_i18n, copy.lang);
        return (
          <p key={index}>
            <strong>{translated(contact.label_i18n, copy.lang) || countryName(country, copy.lang)}</strong>
            <span>{contactLabel(contact, copy)} · {contact.phone}</span>
            {hours && <span>{hours}</span>}
          </p>
        );
      })}
    </div>
  );
}
