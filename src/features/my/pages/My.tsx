import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { chapters } from "../../games";
import { usePlaces, useTravel } from "../../places";
import { useGameStore } from "../../progress";
import { Emergency } from "../ui/Emergency";
import { Portrait } from "../ui/Portrait";
import { Switch } from "../ui/Switch";

// 첫 진입과 긴급 연락처 직행 모두 같은 원화를 추가 요청 없이 표시한다.
const myArt = import.meta.glob<string>([
  "/public/v8/profile/{gear,Phone,Mark,Flag,Globe,Sound,Pin,Star,Link}.svg",
  "/public/v8/{stamp,empty}-*.webp",
], { eager: true, query: "?inline", import: "default" });

export function My({ emergency = false }: { emergency?: boolean }) {
  const places = usePlaces();
  const { state, update, stamps } = useGameStore();
  const { saved } = useTravel();
  const savedCount = places.filter((place) => saved(place.id)).length;
  const start = new Date(state.started);
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.max(0, (day(new Date()) - day(start)) / 86400000);
  const date = [start.getFullYear(), start.getMonth() + 1, start.getDate()]
    .map((x) => String(x).padStart(2, "0"))
    .join(".");
  const rows = [
    ["Phone", "긴급 연락처", paths.emergency, "112 · 119 · 1345 · 대사관"],
    ["Mark", "저장한 곳", paths.saved, savedCount + "곳"],
    ["Flag", "국적", paths.nationality, state.country || "미설정"],
    ["Globe", "언어", paths.language, state.language],
    ["Sound", "소리"],
    ["Pin", "위치", paths.location],
    ["Star", "시작 이야기 다시 보기", paths.intro],
    ["Link", "계정 연결", paths.account, state.linked],
  ];
  return (
    <>
      <div className="pr-my" inert={emergency}>
        <header>
          <h1>마이</h1>
          <Link to={paths.profile} aria-label="프로필 설정">
            <img src={myArt["/public/v8/profile/gear.svg"]} alt="" />
          </Link>
        </header>
        <Link className="pr-pass" to={paths.profile}>
          <span>
            <Portrait color={state.color} />
          </span>
          <div>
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
                    src={myArt[`/public/v8/${earned ? "stamp" : "empty"}-${i + 1}.webp`]}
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
                <img src={myArt[`/public/v8/profile/${icon}.svg`]} alt="" />
                {title}
              </>
            );
            return to ? (
              <Link key={title} to={to}>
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
