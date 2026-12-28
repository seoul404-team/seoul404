import { myCopy } from "../data/copy";
import { useState } from "react";
import { useNavigate } from "react-router";
import { popoColors, popoTheme } from "../../../shared/assets/popo";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";
import { Portrait } from "../ui/Portrait";

export function Profile() {
  const { state, update } = useGameStore();
  const t = myCopy(state.language);
  const navigate = useNavigate();
  const [nickname, rename] = useState(state.nickname);
  const [color, select] = useState(state.color);
  return (
    <div lang={t.lang} className="pr-settings pr-edit">
      <Header backLabel={t.back} title={t.profile} back={paths.my} />
      <Portrait color={color} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!nickname.trim()) return;
          update({ nickname: nickname.trim(), nicknameEdited: true, color });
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
        <h2>{t.color}</h2>
        <div className="pr-colors" style={popoTheme(color)}>
          {[0, 3, 4, 1, 2].map((i) => (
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
    </div>
  );
}
