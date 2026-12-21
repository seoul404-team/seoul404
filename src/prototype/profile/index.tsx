import { useState } from "react";
import { Link, useNavigate, type RouteObject } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { chapters, useGameStore } from "../store";
import { Header } from "../ui";
import { Switch, Position, Nationality, Emergency } from "./Settings";
import { Account, Language, Onboarding } from "./Onboarding";
import "./profile.scss";

export { WelcomeTour } from "./Tour";

const colors = [
  { name: "검정", hex: "#1c1c1e" },
  { name: "주황", hex: "#ff7300" },
  { name: "분홍", hex: "#ff3baa" },
  { name: "연두", hex: "#d4fc4f" },
  { name: "보라", hex: "#8b3fff" },
];

function Portrait({ color }: { color: number }) {
  return (
    <span className="pr-portrait" aria-hidden="true">
      {color !== 0 && <span style={{ backgroundColor: colors[color]?.hex }} />}
    </span>
  );
}

function My({ emergency = false }: { emergency?: boolean }) {
  const { state, update, stamps } = useGameStore();
  const start = new Date(state.started);
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.max(0, (day(new Date()) - day(start)) / 86400000);
  const date = [start.getFullYear(), start.getMonth() + 1, start.getDate()]
    .map((x) => String(x).padStart(2, "0"))
    .join(".");
  const rows = [
    ["Phone", "긴급 연락처", paths.emergency, "112 · 119 · 1345 · 대사관"],
    ["Mark", "저장한 곳", "/my/saved", state.saved.length + "곳"],
    ["Flag", "국적", paths.nationality, state.country],
    ["Globe", "언어", paths.language, state.language],
    ["Sound", "소리"],
    ["Pin", "위치", paths.location],
    ["Star", "시작 이야기 다시 보기", paths.onboarding],
    ["Link", "계정 연결", paths.account, state.linked],
  ];
  return (
    <>
      <div className="pr-my" inert={emergency}>
        <header>
          <h1>마이</h1>
          <Link to={paths.profile} aria-label="프로필 설정">
            <img src="/v8/profile/gear.svg" alt="" />
          </Link>
        </header>
        <Link className="pr-pass" to={paths.profile}>
          <span>
            <Portrait color={state.color} />
          </span>
          <div>
            <small>No. 404-0001</small>
            <strong>{state.nickname}</strong>
            <small>착륙일자 {date}</small>
          </div>
          <b>D+{days}</b>
        </Link>
        <section className="pr-stamps">
          <header>
            <h2>스탬프</h2>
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
                    src={"/v8/" + (earned ? "stamp" : "empty") + "-" + (i + 1) + ".png"}
                    alt={earned ? "획득" : "미획득"}
                  />
                  {name}
                </span>
              );
            })}
          </div>
        </section>
        <section className="pr-options">
          {rows.map(([icon, title, to, info]) => {
            const label = (
              <>
                <img src={"/v8/profile/" + icon + ".svg"} alt="" />
                {title}
              </>
            );
            return to ? (
              <Link key={title} to={to}>
                {label}
                <span>{info}</span>
                {to !== paths.emergency && <i>›</i>}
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

function Profile() {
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
          update({ nickname: nickname.trim(), color });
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
              aria-label={colors[i].name}
              style={{ background: colors[i].hex }}
              onClick={() => select(i)}
            />
          ))}
        </div>
        <p>고른 색은 기지, 탐사, 여권 사진에 모두 적용돼요</p>
        <button className="v-btn" type="submit" disabled={!nickname.trim()}>
          저장
        </button>
      </form>
    </div>
  );
}

export const ProfileRoutes: RouteObject[] = [
  { path: paths.my, element: <My /> },
  { path: "/my/passport", element: <My /> },
  { path: paths.profile, element: <Profile /> },
  { path: paths.emergency, element: <My emergency /> },
  { path: paths.nationality, element: <Nationality /> },
  { path: paths.location, element: <Position /> },
  { path: paths.language, element: <Language /> },
  { path: paths.account, element: <Account /> },
  { path: paths.intro, element: <Onboarding replay /> },
  { path: paths.onboarding, element: <Onboarding /> },
];
