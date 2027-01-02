import { LandingSheet } from "../ui/LandingSheet";
import { myCopy } from "../data/copy";
import { useState } from "react";
import { useNavigate } from "react-router";
import { hiddenColor, popoColors, popoTheme } from "../../../shared/assets/popo";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { displayNickname, guestName, useGameStore } from "../../progress";
import { landing } from "../model/landing";
import { Avatar } from "../ui/Avatar";
import { BackgroundSheet } from "../ui/BackgroundSheet";
import { EditIcon } from "../ui/EditIcon";

export function Profile() {
  const { state, update, openAll } = useGameStore();
  const t = myCopy(state.language);
  const navigate = useNavigate();
  const original = displayNickname(state);
  const [draft, rename] = useState<string>();
  const nickname = draft ?? original;
  // 주사위로 뽑은 이름은 한국어 원문으로 저장해야 언어를 바꿔도 번역된다.
  const [rolled, setRolled] = useState<string>();
  const [rolls, setRolls] = useState(0);
  const changed = !rolled && nickname.trim() !== original;
  function roll() {
    let next = guestName();
    while (next === (rolled ?? state.nickname)) next = guestName();
    setRolled(next);
    rename(displayNickname({ nickname: next, nicknameEdited: false, language: state.language }));
    setRolls(rolls + 1);
  }
  const [draftColor, select] = useState<number>();
  const [draftBackground, setBackground] = useState<string>();
  const [draftStart, land] = useState<string>();
  const color = draftColor ?? state.color;
  const background = draftBackground ?? state.background ?? "white";
  const start = draftStart ?? state.trip?.start ?? "";
  const [calendar, showCalendar] = useState(false);
  const [choosing, choose] = useState(false);
  return (
    <div lang={t.lang} className="pr-settings pr-edit">
      <Header backLabel={t.back} title={t.profile} back={paths.my} />
      <div className="pr-face" style={popoTheme(color)}>
        <Avatar color={color} background={background} />
        <button type="button" aria-label={t.changeBackground} onClick={() => choose(true)}>
          <EditIcon />
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!nickname.trim() || (changed && nickname.length > 12)) return;
          update(latest => {
            const end = latest.trip?.end && latest.trip.end >= start ? latest.trip.end : "";
            return {
              ...(rolled ? { nickname: rolled, nicknameEdited: false } : changed ? { nickname: nickname.trim(), nicknameEdited: true } : {}),
              ...(draftColor === undefined ? {} : { color: draftColor }),
              ...(draftBackground === undefined ? {} : { background: draftBackground }),
              ...(draftStart === undefined ? {} : { trip: start || end ? { start, end } : undefined }),
            };
          });
          if (window.history.state?.idx > 0) navigate(-1);
          else navigate(paths.my, { replace: true });
        }}
      >
        <label htmlFor="pr-name">{t.name}</label>
        <div className="pr-name">
          <input
            id="pr-name"
            value={nickname}
            required
            maxLength={12}
            onFocus={e => { if (rolled || (!state.nicknameEdited && !changed)) e.currentTarget.select(); }}
            onChange={(e) => { setRolled(undefined); rename(e.target.value); }}
          />
          {(changed || nickname.length <= 12) && <span>{nickname.length} / 12</span>}
          <button type="button" className="pr-roll" aria-label={t.roll} onClick={roll}>
            <i key={rolls} data-rolled={rolls > 0 || undefined}><LineIcon name="dice" /></i>
          </button>
        </div>
        <label htmlFor="pr-landing">{t.landingDate}</label>
        <button type="button" id="pr-landing" className="pr-name pr-date" aria-haspopup="dialog" onClick={() => showCalendar(true)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18" />
          </svg>
          {landing(start)?.date ?? t.setLanding}
          <b>{landing(start)?.dday}</b>
        </button>
        <h2>{t.color}</h2>
        <div className="pr-colors" style={popoTheme(color)}>
          {[0, 3, 1, 2, 4, ...(openAll || state.hiddenColor ? [hiddenColor] : [])].map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === color}
              aria-label={t.colors[i]}
              style={{ backgroundColor: popoColors[i].chip }}
              onClick={() => select(i)}
            />
          ))}
        </div>
        <p>{t.hint}</p>
        <button className="v-btn" type="submit" disabled={!nickname.trim() || (changed && nickname.length > 12)}>
          {t.save}
        </button>
      </form>
      {calendar && <LandingSheet copy={t} start={start} color={color} select={land} close={() => showCalendar(false)} />}
      {choosing && (
        <BackgroundSheet color={color} background={background} select={setBackground} close={() => choose(false)} copy={t} />
      )}
    </div>
  );
}
