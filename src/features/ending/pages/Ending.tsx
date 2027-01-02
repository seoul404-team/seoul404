import "../ending.scss";
import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { common, languageKey } from "../../../shared/i18n";
import { useBack } from "../../../shared/navigation/useBack";
import { Film } from "../../../shared/ui/Film";
import { games } from "../../games";
import { seeFilm, useGameStore } from "../../progress";
import { endingCopy } from "../data/copy";
import { endingSounds } from "../data/endingSounds";
import { ClosingLogo } from "../ui/ClosingLogo";

export function Ending() {
  const { completed } = useGameStore();
  if (completed < games.length) return <Navigate replace to={paths.recovery} />;
  return <Farewell />;
}

const lastScene = "/v8/story/ending-last.webp";

function Farewell() {
  const { state } = useGameStore();
  const { state: from } = useLocation();
  const navigate = useNavigate();
  // 이 방문 기록으로 돌아올 때만 영상과 마무리 연출을 생략한다.
  const [returning] = useState(() => from?.endingFinished === true);
  const [playing, setPlaying] = useState(!returning);
  useEffect(() => seeFilm("ending"), []);
  const finish = useCallback(() => {
    setPlaying(false);
    navigate(paths.ending, { replace: true, state: { ...from, endingFinished: true } });
  }, [navigate, from]);
  const goBack = useBack(from?.fromMap ? paths.exploration : paths.base);
  const { t, lang } = endingCopy(state.language);
  return (
    <div lang={lang} className={playing ? "rm-farewell" : "rm-ending"} data-returning={returning || undefined} data-node-id="3188:14118">
      <img src={lastScene} alt="" />
      {playing ? (
        <>
          <Film src="/v8/story/ending" still={lastScene} label={t("film")} onEnd={finish}
            sounds={state.sound ? endingSounds : undefined} />
          <button className="v-skip" onClick={finish}>SKIP</button>
        </>
      ) : (
        <>
          <button onClick={goBack} aria-label={common[languageKey(state.language)].back}>
            <span className="v-back" />
          </button>
          <header>
            {returning ? <picture><img src="/v8/profile/wordmark.svg" alt="SEOUL404" /></picture> : <ClosingLogo />}
            <h1>{t("farewell")}</h1>
          </header>
          <Link to={paths.recap} className="v-btn">
            {t("look")}
          </Link>
          <Link to={from?.fromMap ? paths.exploration : paths.discover} className="v-btn" onClick={event => {
            if (!from?.fromMap || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            goBack();
          }}>
            {t(from?.fromMap ? "toMap" : "toDiscover")}
          </Link>
        </>
      )}
    </div>
  );
}
