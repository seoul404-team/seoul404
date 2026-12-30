import { lazy, Suspense, useState } from "react";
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

// 여권 그림은 펼칠 때만 받는다.
const PassportSheet = lazy(() => import("../ui/PassportSheet").then(({ PassportSheet }) => ({ default: PassportSheet })));

// 첫 진입과 긴급 연락처 직행 모두 같은 원화를 추가 요청 없이 표시한다.
const myArt = import.meta.glob<string>([
  "/public/v8/profile/{CallPhone,Kakao,Google,Apple}.svg",
  "/public/v8/{stamp,empty}-*.webp",
], { eager: true, query: "?inline", import: "default" });

export function My({ emergency = false }: { emergency?: boolean }) {
  const { state, update, stamps } = useGameStore();
  const t = myCopy(state.language);
  // 여권을 연 스탬프의 동네 번호. "여권 보기"로 열면 0이고 도장을 찍지 않는다.
  const [pressed, setPressed] = useState<number>();
  const { saved } = useTravel({ refresh: state.saved.length > 0 });
  const savedCount = new Set(state.saved.filter(saved)).size;
  const landed = landing(state.trip?.start);
  const provider = (["Kakao", "Google", "Apple"] as const).find(name => name === state.linked);
  // 긴급 연락처만 제목 없이 카드로 두고, 나머지는 묶음 제목으로 나눈다.
  const groups = [
    [["phone", t.emergency, paths.emergency, "112 · 119 · 1330 · 1345"]],
    [
      ["bookmark", t.saved, paths.saved, t.count(savedCount)],
      ["star", t.recap, paths.recap],
    ],
    [
      ["user", t.account, paths.account, provider
        ? <><img src={myArt[`/public/v8/profile/${provider}.svg`]} alt="" />{t.providers[provider]}</>
        : t.guest],
      ["flag", t.country, paths.nationality, countryName(state.country, t.lang) || t.none],
      ["globe", t.language, paths.language, state.language],
    ],
    [
      ["volume", t.sound, "sound"],
      ["map-pin", t.skip, "location"],
    ],
  ] as const;
  return (
    <>
      <div className="pr-my" lang={t.lang} inert={emergency}>
        <header>
          <h1>{t.my}</h1>
        </header>
        <Link className="pr-pass" style={popoTheme(state.color)} to={paths.profile} aria-label={[displayNickname(state), t.profile, t.color].join(" · ")}>
          <Avatar color={state.color} background={state.background}>
            <EditIcon />
          </Avatar>
          <div>
            <small>{landed ? `${t.landed} ${landed.date}` : t.setLanding}</small>
            <strong>{displayNickname(state)}</strong>
          </div>
          {landed && <b>{landed.dday}</b>}
        </Link>
        <section className="pr-stamps">
          <header>
            <h2>{t.stamps}</h2>
            <button type="button" aria-haspopup="dialog" onClick={() => setPressed(0)}>
              {t.openPassport}
              <LineIcon name="chevron-right" size={16} />
            </button>
          </header>
          <div>
            {chapters.map((name, i) => {
              const earned = stamps.includes(i + 1);
              return (
                <button type="button" key={name} className={earned ? "earned" : ""} aria-haspopup="dialog" onClick={() => setPressed(i + 1)}>
                  <img
                    src={myArt[`/public/v8/${earned ? "stamp" : "empty"}-${i + 1}.webp`]}
                    alt={earned ? t.earned : t.missing}
                  />
                  {t.areas[i]}
                </button>
              );
            })}
          </div>
        </section>
        {groups.map((rows, index) => <section className="pr-options" key={rows[0][0]}>
          {index > 0 && <h2>{t.groups[index - 1]}</h2>}
          {rows.map(([icon, title, to, info]) => {
            const label = (
              <>
                {icon === "phone" ? <img src={myArt["/public/v8/profile/CallPhone.svg"]} alt="" /> : <LineIcon name={icon} size={20} />}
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
                <LineIcon name="chevron-right" size={16} />
              </Link>
            );
          })}
        </section>)}
      </div>
      {pressed !== undefined && <Suspense><PassportSheet chapter={pressed} close={() => setPressed(undefined)} /></Suspense>}
      {emergency && <Emergency />}
    </>
  );
}
