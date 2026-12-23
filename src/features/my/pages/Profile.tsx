import { useState } from "react";
import { useNavigate } from "react-router";
import { popoColors } from "../../../shared/assets/popo";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";
import { Portrait } from "../ui/Portrait";

export function Profile() {
  const { state, update } = useGameStore();
  const navigate = useNavigate();
  const [nickname, rename] = useState(state.nickname);
  const [color, select] = useState(state.color);
  return (
    <div className="pr-settings pr-edit">
      <Header title="프로필 설정" back={paths.my} />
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
        <label htmlFor="pr-name">이름</label>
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
        <h2>포포 컬러</h2>
        <div className="pr-colors">
          {[0, 3, 4, 1, 2].map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === color}
              aria-label={popoColors[i].name}
              style={{ backgroundColor: popoColors[i].chip }}
              onClick={() => select(i)}
            />
          ))}
        </div>
        <p>고른 색은 기지, 탐사, 마이 사진에 모두 적용돼요</p>
        <button className="v-btn" type="submit" disabled={!nickname.trim()}>
          저장
        </button>
      </form>
    </div>
  );
}
