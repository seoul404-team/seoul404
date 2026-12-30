import { useCallback, useEffect, useState } from "react";
import { preload } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { wakeSound } from "../../../shared/audio/sound";
import { paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { Film } from "../../../shared/ui/Film";
import { useBack } from "../../../shared/navigation/useBack";
import { LoadingMark } from "../../../shared/ui/LoadingMark";
import { prepareDiscovery } from "../../discover";
import { seeFilm, useGameStore } from "../../progress";
import { introSounds } from "../data/introSounds";
import { welcomeCopy } from "../model/copy";
import { Language } from "../ui/Language";
import { Social } from "../ui/Social";
import { Entry } from "./Entry";

const night = "/v8/onboarding/intro-night.webp";
const stretch = "/v8/profile/stretch.svg";
const dance = "/v8/profile/dance.svg";
const ticket = "/v8/room/ticket.webp";

function prepareAccountFonts(copy: ReturnType<typeof welcomeCopy>) {
  if (!document.fonts?.load) return;
  // 한국어·영어는 언어 선택 화면과 같은 글꼴을 사용한다.
  const providers = copy.providers.join("");
  if (copy.lang.startsWith("zh")) {
    return document.fonts.load('500 16px "Noto Sans SC"', providers).catch(() => {});
  }
  if (copy.lang !== "ja") return;
  return Promise.allSettled([
    document.fonts.load("700 20px Paperlogy", copy.guest),
    document.fonts.load("500 16px Paperlogy", providers),
    document.fonts.load("400 12px Paperlogy", copy.transfer),
  ]);
}

// 3188:15075는 재생이 끝나거나 화면을 누르면 언어 선택으로 넘어간다.
function Splash({ next }: { next: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(next, 5400);
    return () => window.clearTimeout(timer);
  }, [next]);

  return (
    <div className="pr-splash" data-node-id="3188:15075" role="status" aria-label="서울404 시작"
      onClick={() => { wakeSound(); next(); }} onContextMenu={(event) => event.preventDefault()}>
      <LoadingMark />
    </div>
  );
}

function Story({ next }: { next: () => void }) {
  const { state } = useGameStore();
  const copy = welcomeCopy(state.language);
  useEffect(() => seeFilm("intro"), []);
  return (
    <div className="pr-film" data-node-id="3188:15242" lang={copy.lang}>
      <Film src="/v8/story/intro" still={night} label={copy.arrival} onEnd={next}
        sounds={state.sound ? introSounds : undefined} />
      <button className="v-skip" onClick={next}>
        SKIP
      </button>
    </div>
  );
}

export function Onboarding({ replay = false }: { replay?: boolean }) {
  const { state, update } = useGameStore();
  const navigate = useNavigate();
  const goBack = useBack(paths.my);
  const copy = welcomeCopy(state.language);
  const { state: entry } = useLocation();
  const [step, setStep] = useState(entry?.startAtSplash ? undefined : state.welcomeStep);
  const choosing = !step || step === "language";
  const needsGift = !state.gift && !state.onboarded;
  const welcome = !replay && (needsGift || entry?.repeatWelcome === true);
  useEffect(() => {
    if (!welcome || window.placeGallery?.saveData) return;
    if (choosing) preload(stretch, { as: "image", fetchPriority: "low" });
    else window.prepareTabFonts?.(copy.lang);
    if (needsGift) preload(dance, { as: "image", fetchPriority: "low" });
    // 현재 화면의 글꼴을 먼저 받는다. 사용자 입력과 화면 전환은 이 작업을 기다리지 않는다.
    let cancelled = false;
    const frame = requestAnimationFrame(async () => {
      await document.fonts?.ready;
      if (cancelled) return;
      if (choosing) await prepareAccountFonts(copy);
      if (cancelled) return;
      if (needsGift) preload(ticket, { as: "image", fetchPriority: "low" });
      if (!choosing) prepareDiscovery();
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); };
  }, [welcome, choosing, needsGift, copy]);
  const showLanguage = useCallback(() => setStep("language"), []);
  // 다시 보기 중에는 기존 승차권과 안내 완료 기록을 유지합니다.
  const advance = useCallback(
    (next: "guest" | "gift") => {
      setStep(next);
      if (!state.gift && !state.onboarded) update({ welcomeStep: next });
    },
    [state.gift, state.onboarded, update],
  );
  // 3188:16231의 네 버튼은 같은 선물 화면으로 이동하며 인증 상태를 변경하지 않습니다.
  function showGift() {
    const welcomeReturn = entry?.welcomeReturn;
    if (state.gift || state.onboarded) {
      // 명시적으로 다시 시작한 경우 이미 받은 승차권은 건너뛴다.
      navigate(paths.discover, {
        replace: true, state: { welcomeTour: true, repeatTour: state.onboarded, welcomeReturn },
      });
      return;
    }
    advance("gift");
    if (entry?.startAtSplash) navigate(paths.onboarding, { replace: true, state: { welcomeReturn } });
  }
  function receiveGift() {
    if (!state.onboarded) update({ gift: true, welcomeStep: "discover" });
    else if (!state.gift) update({ gift: true });
  }

  if (replay) return <Story next={goBack} />;
  if (!welcome) return <Entry />;
  // 자동 전환이 시작되기 전에 다음 장면의 원화를 요청한다. 현재 화면의 재생 시간은 유지한다.
  if (!step) preload("/v8/profile/gaze.svg", { as: "image" });
  switch (step) {
    case "story": // 이전 버전에서 인트로 도중 중단한 사용자도 계정 선택으로 이어진다.
    case "guest":
      return (
        <div className="pr-welcome pr-guest" data-node-id="3188:16231" lang={copy.lang}>
          <header>
            <h1>{copy.welcome}</h1>
            <p>{copy.transfer}</p>
          </header>
          <img src={stretch} alt="" />
          <button className="v-btn" onClick={showGift}>
            {copy.guest}
          </button>
          <div>{copy.or}</div>
          <Social onContinue={showGift} />
        </div>
      );
    case "gift":
      return (
        <div className="pr-welcome pr-gift" data-node-id="3188:15262" lang={copy.lang}>
          <h1>{copy.gift}</h1>
          <p>{copy.from}</p>
          <section>
            {!state.gift && <b>NEW</b>}
            <img src={ticket} alt="" />
            <span>{copy.ticket}</span>
          </section>
          <img src={dance} alt="" />
          <button className="v-btn" onClick={receiveGift}>
            {copy.receive}
          </button>
          <Confetti />
        </div>
      );
    default: {
      // 실제 언어 화면을 로고 아래에서 준비한다. 로고를 바로 눌러도 빈 화면을 거치지 않는다.
      const loading = !step;
      return (
        <>
          {loading && <Splash next={showLanguage} />}
          <Language covered={loading} next={() => advance("guest")} />
        </>
      );
    }
  }
}
