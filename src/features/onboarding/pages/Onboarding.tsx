import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { preload } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Confetti } from "../../../shared/ui/Confetti";
import { useScreenFonts } from "../../../shared/ui/useScreenFonts";
import { LoadingMark } from "../../../shared/ui/LoadingMark";
import { useGameStore } from "../../progress";
import { prepareDiscovery } from "../../discover";
import { welcomeCopy } from "../model/copy";
import { Language } from "../ui/Language";
import { Social } from "../ui/Social";
import { Entry } from "./Entry";

const night = "/v8/onboarding/intro-night.webp";
const stretch = "/v8/profile/stretch.svg";
const guestArt = [stretch, "/v8/profile/Kakao.svg", "/v8/profile/Google.svg", "/v8/profile/Apple.svg"];
const dance = "/v8/profile/dance.svg";
const ticket = "/v8/room/ticket.webp";

function preloadWelcome(step?: string) {
  if (step !== "guest") {
    for (const src of guestArt) preload(src, { as: "image", fetchPriority: "low" });
  }
  preload(dance, { as: "image", fetchPriority: "low" });
  preload(ticket, { as: "image", fetchPriority: "low" });
}

// 3188:15075는 재생이 끝나거나 화면을 누르면 다음으로 넘어간다. SKIP은 다음 화면부터 제공한다.
function TimedScene({ story, next }: { story: boolean; next: () => void }) {
  const { state } = useGameStore();
  const copy = welcomeCopy(state.language);
  const [playing, setPlaying] = useState(!story);
  const play = useCallback(() => setPlaying(true), []);
  const film = useScreenFonts(story ? "story" : undefined, copy.lang, play);
  useLayoutEffect(() => {
    // SKIP 글꼴을 기다리는 시간을 야경 재생 시간에서 빼지 않는다.
    if (!playing) return;
    const timer = window.setTimeout(next, story ? 2500 : 5400);
    return () => window.clearTimeout(timer);
  }, [story, next, playing]);

  useEffect(() => {
    if (story) return;
    // 첫 프레임을 그린 후에만 이후 장면의 추가 원화를 요청한다.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (!window.placeGallery?.saveData) preloadWelcome();
        window.placeGallery?.warmSplash();
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      window.placeGallery?.finishSplash();
    };
  }, [story]);

  if (!story)
    return (
      <div className="pr-splash" data-node-id="3188:15075" role="status" aria-label="서울404 시작"
        onClick={next} onContextMenu={(event) => event.preventDefault()}>
        <LoadingMark />
      </div>
    );
  return (
    <div ref={film} className="pr-film" data-node-id="3188:15242" lang={copy.lang}>
      <img src={night} fetchPriority="high" alt={copy.arrival} />
      <button className="pr-skip" onClick={next}>
        SKIP
      </button>
    </div>
  );
}

export function Onboarding({ replay = false }: { replay?: boolean }) {
  const { state, update } = useGameStore();
  const navigate = useNavigate();
  const copy = welcomeCopy(state.language);
  const { state: entry } = useLocation();
  const [step, setStep] = useState(entry?.startAtSplash ? undefined : state.welcomeStep);
  const preparing = !replay && (step === "story" || step === "guest" || step === "gift");
  useEffect(() => {
    if (!preparing) return;
    prepareDiscovery(state.language);
  }, [preparing, state.language]);
  const panel = useScreenFonts(step, copy.lang);
  const [languageReady, setLanguageReady] = useState(false);
  const markReady = useCallback(() => setLanguageReady(true), []);
  const showLanguage = useCallback(() => setStep("language"), []);
  // 다시 보기 중에는 기존 승차권과 안내 완료 기록을 유지합니다.
  const advance = useCallback(
    (next: "story" | "guest" | "gift") => {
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
  const endStory = useCallback(() => {
    if (replay) navigate(paths.my, { replace: true });
    else advance("guest");
  }, [navigate, replay, advance]);

  if (replay) return <TimedScene story next={endStory} />;
  if (!entry?.repeatWelcome && (state.onboarded || state.gift)) return <Entry />;
  // 자동 전환이 시작되기 전에 다음 장면의 원화를 요청한다. 현재 화면의 재생 시간은 유지한다.
  if (!step) preload("/v8/profile/gaze.svg", { as: "image" });
  if (!step || step === "language") preload(night, { as: "image", fetchPriority: "low" });
  if (step && step !== "gift") preloadWelcome(step);
  switch (step) {
    case "story":
      return <TimedScene story next={endStory} />;
    case "guest":
      return (
        <div ref={panel} className="pr-welcome pr-guest" data-node-id="3188:16231" lang={copy.lang}>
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
        <div ref={panel} className="pr-welcome pr-gift" data-node-id="3188:15262" lang={copy.lang}>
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
      const loading = !step || !languageReady;
      return (
        <>
          {loading && <TimedScene story={false} next={showLanguage} />}
          <Language covered={loading} onReady={markReady} next={() => advance("story")} />
        </>
      );
    }
  }
}
