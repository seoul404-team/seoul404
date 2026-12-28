import { myCopy } from "../data/copy";
import { useState } from "react";
import { useNavigate } from "react-router";
import { popoColors, popoTheme } from "../../../shared/assets/popo";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";
import { landing } from "../model/landing";
import { Avatar } from "../ui/Avatar";
import { BackgroundSheet } from "../ui/BackgroundSheet";
import { PhotoIcon } from "../ui/PhotoIcon";

export function Profile() {
  const { state, update } = useGameStore();
  const t = myCopy(state.language);
  const navigate = useNavigate();
  const [nickname, rename] = useState(state.nickname);
  const [color, select] = useState(state.color);
  const [background, setBackground] = useState(state.background ?? "white");
  const [start, land] = useState(state.trip?.start ?? "");
  const [choosing, choose] = useState(false);
  return (
    <div lang={t.lang} className="pr-settings pr-edit">
      <Header backLabel={t.back} title={t.profile} back={paths.my} />
      <div className="pr-face">
        <Avatar color={color} background={background} />
        <button type="button" aria-label={t.changeBackground} onClick={() => choose(true)}>
          <PhotoIcon />
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!nickname.trim()) return;
          // 여행 종료일은 착륙일보다 빠르지 않을 때만 이어 쓴다.
          const end = state.trip?.end && state.trip.end >= start ? state.trip.end : "";
          update({
            nickname: nickname.trim(),
            nicknameEdited: true,
            color,
            background,
            trip: start || end ? { start, end } : undefined,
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
            onChange={(e) => rename(e.target.value)}
          />
          <span>{nickname.length} / 12</span>
        </div>
        <label htmlFor="pr-landing">{t.landingDate}</label>
        <div className="pr-name">
          <input id="pr-landing" type="date" max="9999-12-31" value={start} onChange={(e) => land(e.target.value)} />
          <b>{landing(start)?.dday}</b>
        </div>
        <h2>{t.color}</h2>
        <div className="pr-colors" style={popoTheme(color)}>
          {[0, 3, 1, 2, 4].map((i) => (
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
        <button className="v-btn" type="submit" disabled={!nickname.trim()}>
          {t.save}
        </button>
      </form>
      {choosing && (
        <BackgroundSheet color={color} background={background} select={setBackground} close={() => choose(false)} copy={t} />
      )}
    </div>
  );
}
