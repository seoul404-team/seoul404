import { LineIcon } from "../../../shared/ui/LineIcon";
import { EditIcon } from "../ui/EditIcon";
import { popoTheme } from "../../../shared/assets/popo";
import { myCopy } from "../data/copy";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { countryName } from "../data/countryNames";
import { landing } from "../model/landing";
import { chapters } from "../../games";
import { useTravel } from "../../places";
import { displayNickname, useGameStore } from "../../progress";
import { Emergency } from "../ui/Emergency";
import { Avatar } from "../ui/Avatar";
import { Switch } from "../ui/Switch";

// 첫 진입과 긴급 연락처 직행 모두 같은 원화를 추가 요청 없이 표시한다.
const myArt = import.meta.glob<string>([
  "/public/v8/profile/{CallPhone,Mark,Flag,Globe,Sound,Pin,Star,Kakao,Google,Apple}.svg",
  "/public/v8/{stamp,empty}-*.webp",
], { eager: true, query: "?inline", import: "default" });

export function My({ emergency = false }: { emergency?: boolean }) {
  const { state, update, stamps } = useGameStore();
  const t = myCopy(state.language);
  const { saved } = useTravel({ refresh: state.saved.length > 0 });
  const savedCount = new Set(state.saved.filter(saved)).size;
  const landed = landing(state.trip?.start);
  const provider = (["Kakao", "Google", "Apple"] as const).find(name => name === state.linked);
  const signedIn = provider && t.signedIn[provider];
  const rows = [
    ["CallPhone", t.emergency, paths.emergency, "112 · 119 · 1330 · 1345"],
    ["Mark", t.saved, paths.saved, t.count(savedCount)],
    ["Flag", t.country, paths.nationality, countryName(state.country, t.lang) || t.none],
    ["Globe", t.language, paths.language, state.language],
    ["Sound", t.sound, "sound"],
    ["Pin", t.skip, "location"],
    ["Star", t.recap, paths.recap],
  ];
  return (
    <>
      <div className="pr-my" lang={t.lang} inert={emergency}>
        <header>
          <h1>{t.my}</h1>
        </header>
        <Link className="pr-pass" style={popoTheme(state.color)} to={paths.profile} aria-label={[displayNickname(state), signedIn, t.profile, t.color].filter(Boolean).join(" · ")}>
          <Avatar color={state.color} background={state.background}>
            <EditIcon />
          </Avatar>
          <div>
            {provider && <small className="pr-login">
              <img src={myArt[`/public/v8/profile/${provider}.svg`]} alt="" />{signedIn}
            </small>}
            <strong>{displayNickname(state)}</strong>
            <small>{landed ? `${t.landed} ${landed.date}` : t.setLanding}</small>
          </div>
          {landed && <b>{landed.dday}</b>}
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
            return to === "sound" || to === "location" ? (
              <div key={title}>
                {label}
                <Switch title={title} checked={state[to]} toggle={() => update({ [to]: !state[to] })} />
              </div>
            ) : (
              <Link key={title} to={to} state={to === paths.emergency ? { from: paths.my } : undefined}
                className={to === paths.emergency ? "pr-emergency-link" : undefined}>
                {label}
                <span>{info}</span>
                {to !== paths.emergency && <LineIcon name="chevron-right" size={16} />}
              </Link>
            );
          })}
        </section>
      </div>
      {emergency && <Emergency />}
    </>
  );
}
