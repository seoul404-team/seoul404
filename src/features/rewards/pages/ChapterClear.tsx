import "../rewards.scss";
import { useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { useBack } from "../../../shared/navigation/useBack";
import { Missing } from "../../../shared/ui/Missing";
import { chapters, gameCopy, games } from "../../games";
import { useGameStore } from "../../progress";
import { lastSounds, restoredSounds, skipSounds, stampSounds } from "../data/sounds";
import { useSounds } from "../../../shared/audio/useSounds";
import { useStampTime } from "../hooks/useStampTime";
import { parseChapterId } from "../model/chapterId";
import { beats, finale } from "../model/stampBoard";
import { StampBoard } from "../ui/StampBoard";

export function ChapterClear() {
  const c = parseChapterId(useParams().chapterId);
  const { state: from } = useLocation();
  const goBack = useBack(paths.gameList);
  const { state, stamps, completed, cleared, openAll } = useGameStore();
  const won = c !== undefined && stamps.includes(c);
  const latest = state.runs.find((r) => r.stars && (openAll ? r.id === from?.previewRun : r.first));
  // 카드 화면에서 "스탬프 받기"로 왔을 때만 새로 찍는다. 게임 목록에서 다시 보면 완성된 기판만 보여준다.
  const fresh = !!from?.stamped && won && !!latest && (openAll || latest.chapterClear) && games.some((g) => g.code === latest.code && g.chapter === c);
  // 마지막 스탬프면 회로가 모두 켜지고 복구 완료로 끝난다.
  const preview = openAll && !latest?.chapterClear;
  const last = fresh && (openAll ? !!latest?.complete : completed === games.length);
  const { time, moving, playing, skip } = useStampTime(fresh, 0, last ? finale.end : beats.end);
  const [skipped, setSkipped] = useState(!moving);
  const sounds = last ? (skipped ? restoredSounds : lastSounds) : skipped ? skipSounds : stampSounds;
  useSounds(fresh && state.sound ? sounds : undefined);
  if (c === undefined) return <Missing />;
  const { t, area: areaName, lang, back } = gameCopy(state.language);
  const area = areaName(c);
  const hit = time - beats.hit;
  const before = completed - 1;
  // 마지막 숫자는 색이 다 차는 순간에 맞춰 100%가 된다.
  const count = fresh && !openAll ? before + Math.min(1, Math.max(0, last ? hit / (finale.open - beats.hit) : (hit - 0.35) / 0.6)) : completed;
  const got = t(fresh && !preview ? "gotStamp" : "stamp", area);
  const done = last && time >= finale.open;
  const title = done ? t("restored") : got;
  const typed = Math.floor((done ? time - finale.open : hit) / 0.05) + 1;
  const onSkip = () => {
    skip();
    // 중요한 순간이 지나기 전에 건너뛰면 그 소리만 바로 낸다.
    if (time < (last ? finale.open : beats.hit)) setSkipped(true);
  };
  return (
    <div className="ga-clear ga-celebrate" lang={lang} data-chapter={c} onClick={playing ? onSkip : undefined}>
      <button type="button" className="ga-back" aria-label={back} onClick={goBack}>
        <span className="v-back" aria-hidden="true" />
      </button>
      <strong className="ga-rate" data-done={hit >= 0.35 || undefined} data-full={(done && moving) || undefined}>{Math.round((count * 100) / games.length)}<span>%</span></strong>
      <h2 aria-label={done ? `${got} ${title}` : title}>{hit < 0 || (last && !done) ? t("recovery") : playing ? [...title].slice(0, typed).join("") : title}</h2>
      <small>
        {hit < 0 && !openAll
          ? t("stampCount", stamps.length - 1, chapters.length)
          : `${t(won ? "stamped" : "stampHow")} · ${stamps.length} / ${chapters.length}`}
      </small>
      <Link to={paths.recovery} onClick={(event) => { if (playing) event.preventDefault(); }}>
        <StampBoard time={time} moving={moving} fresh={fresh ? c : 0} stamps={stamps} cleared={cleared} color={state.color}
          label={t("stampCount", stamps.length, chapters.length)} loading={t("restoring", area)} />
      </Link>
      <footer>
        <Link to={paths.my}>{t("seeMy")}</Link>
        <Link to={won ? href.comic(String(c)) : paths.gameList} state={{ chapter: c, afterGame: openAll && fresh ? latest?.code : undefined }}>
          {t(won ? "story" : "seeList")}
        </Link>
      </footer>
    </div>
  );
}
