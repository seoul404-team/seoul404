import { popoTheme } from "../../../shared/assets/popo";
import { myCopy } from "../data/copy";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { countryName } from "../data/countryNames";
import { chapters } from "../../games";
import { usePlaces, useTravel } from "../../places";
import { useGameStore } from "../../progress";
import { Emergency } from "../ui/Emergency";
import { Portrait } from "../ui/Portrait";
import { Switch } from "../ui/Switch";

// 첫 진입과 긴급 연락처 직행 모두 같은 원화를 추가 요청 없이 표시한다.
const myArt = import.meta.glob<string>([
  "/public/v8/profile/{CallPhone,Mark,Flag,Globe,Sound,Pin,Star,Link}.svg",
  "/public/v8/{stamp,empty}-*.webp",
], { eager: true, query: "?inline", import: "default" });

export function My({ emergency = false }: { emergency?: boolean }) {
  const places = usePlaces();
  const { state, update, stamps } = useGameStore();
  const t = myCopy(state.language);
  const { saved } = useTravel();
  const savedCount = places.filter((place) => saved(place.id)).length;
  const start = new Date(state.started);
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.max(0, (day(new Date()) - day(start)) / 86400000);
  const date = [start.getFullYear(), start.getMonth() + 1, start.getDate()]
    .map((x) => String(x).padStart(2, "0"))
    .join(".");
  const rows = [
    ["CallPhone", t.emergency, paths.emergency, "112 · 119 · 1330 · 1345"],
    ["Mark", t.saved, paths.saved, t.count(savedCount)],
    ["Flag", t.country, paths.nationality, countryName(state.country, t.lang) || t.none],
    ["Globe", t.language, paths.language, state.language],
    ["Sound", t.sound],
    ["Pin", t.location, paths.location],
    ["Star", t.replay, paths.intro],
    ["Link", t.account, paths.account, state.linked],
  ];
  return (
    <>
      <div className="pr-my" lang={t.lang} inert={emergency}>
        <header>
          <h1>{t.my}</h1>
        </header>
        <Link className="pr-pass" style={popoTheme(state.color)} to={paths.profile} aria-label={`${state.nickname} · ${t.profile} · ${t.color}`}>
          <span>
            <Portrait color={state.color} />
            <svg className="pr-color-edit" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <path d="M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4" />
            </svg>
          </span>
          <div>
            <strong>{state.nickname}</strong>
            <small>{t.landed} {date}</small>
          </div>
          <b>D+{days}</b>
        </Link>
        <section className="pr-stamps">
          <header>
            <h2>{t.stamps}</h2>
            <b>
              {stamps.length} / {chapters.length}
            </b>
          </header>
          <div>
            {chapters.map((name, i) => {
              const earned = stamps.includes(i + 1);
              return (
                <span key={name} className={earned ? "earned" : ""}>
                  <img
                    src={myArt[`/public/v8/${earned ? "stamp" : "empty"}-${i + 1}.webp`]}
                    alt={earned ? t.earned : t.missing}
                  />
                  {t.areas[i]}
                </span>
              );
            })}
          </div>
        </section>
        <section className="pr-options">
          {rows.map(([icon, title, to, info]) => {
            const label = (
              <>
                <img src={myArt[`/public/v8/profile/${icon}.svg`]} alt="" />
                {title}
              </>
            );
            return to ? (
              <Link key={title} to={to} className={to === paths.emergency ? "pr-emergency-link" : undefined}>
                {label}
                {to === paths.location ? (
                  <span className="pr-switch" data-enabled={state.location} aria-hidden="true" />
                ) : (
                  <>
                    <span>{info}</span>
                    {to !== paths.emergency && <i>›</i>}
                  </>
                )}
              </Link>
            ) : (
              <div key={title}>
                {label}
                <Switch
                  title={title}
                  checked={state.sound}
                  toggle={() => update({ sound: !state.sound })}
                />
              </div>
            );
          })}
        </section>
      </div>
      {emergency && <Emergency />}
    </>
  );
}
