import { KeyboardGuide, validControls, type Controls } from "./KeyboardGuide";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { reloadScreen } from "../../../shared/navigation/recovery";
import { ScreenLoadError } from "../../../shared/navigation/screen";
import { useLanguage } from "../../progress";
import { gameCopy } from "../data/copy";

type Result = { stars: number; score: number; unit: string; feats?: number; preview?: string };

export function validPreview(value: unknown): value is string {
  return typeof value === "string" && value.length <= 350000 &&
    /^data:image\/(webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

// 한 판에서 셀 수 있는 값을 넘으면 잘못된 값으로 보고 버린다.
export const validFeats = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) > 0 && Number(value) <= 100_000;

type GameEngineProps = {
  code: string;
  onFinish: (result: Result) => void;
  onExit: () => void;
  // 켜 두면 배경만 그리고 기다린다. 끄는 순간 게임을 연다.
  hold?: boolean;
  // 실패 안내를 보여 줄 때 부른다.
  onFail?: () => void;
  colorIndex?: number;
  sound?: boolean;
  bestScore?: number;
  showTutorial?: boolean;
  // 안내를 끝까지 봤거나 건너뛰었을 때 부른다.
  onGuided?: () => void;
  onPlaying?: () => void;
};

function validResult(value: Result) {
  return (
    Number.isInteger(value.stars) &&
    value.stars >= 0 &&
    value.stars <= 3 &&
    Number.isSafeInteger(value.score) &&
    value.score >= 0 &&
    ["점", "m", "칸", "권"].includes(value.unit)
  );
}

// Only geometry is sent to the isolated canvas. Its origin is opaque.
function sizeStage(frame: HTMLIFrameElement) {
  const { clientWidth: width, clientHeight: height } = frame;
  if (width && height) frame.contentWindow?.postMessage({ type: "arcade:viewport", width, height }, "*");
}

// 틀 안에서는 휴대폰 상태 표시줄 높이를 읽을 수 없어 바깥에서 재서 넘긴다.
const safeTop = () =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-top")) || 0;

// A new route owns a fresh canvas and input listeners, even for a replay.
export function GameEngine(props: GameEngineProps) {
  const [attempt, setAttempt] = useState(0);
  return <Stage key={`${props.code}:${attempt}`} {...props} onRetry={() => setAttempt((n) => n + 1)} />;
}

function Stage({
  code,
  onFinish,
  onExit,
  hold = false,
  onFail,
  onRetry,
  colorIndex = 0,
  bestScore = 0,
  sound = true,
  showTutorial = true,
  onGuided,
  onPlaying,
}: GameEngineProps & { onRetry: () => void }) {
  const language = useLanguage();
  const frame = useRef<HTMLIFrameElement>(null);
  const [html, setHtml] = useState("");
  const [loadError, setLoadError] = useState<ScreenLoadError>();
  const [failure, setFailure] = useState<"game" | "offline-game" | "offline-load">();
  const [ready, setReady] = useState(false);
  const [controls, setControls] = useState<Controls>();
  const exit = useEffectEvent(onExit);
  const finish = useEffectEvent(onFinish);
  const failing = useEffectEvent(() => onFail?.());
  const guided = useEffectEvent(() => onGuided?.());
  const playing = useEffectEvent(() => onPlaying?.());
  // 다른 탭의 설정이나 기록이 바뀌어도 이 판의 문서는 유지하고, 소리만 실시간으로 전달한다.
  const [initial] = useState(() => ({
    language, hold, showTutorial, sound,
    colorIndex: Number.isInteger(colorIndex) && colorIndex >= 0 && colorIndex <= 5 ? colorIndex : 0,
    bestScore: Number.isSafeInteger(bestScore) ? bestScore : 0,
  }));

  useEffect(() => {
    let closed = false;
    let startedPlaying = false;
    const fail = (reason: NonNullable<typeof failure> = navigator.onLine ? "game" : "offline-game") => {
      if (!closed) {
        setFailure(reason);
        failing();
      }
      closed = true;
    };
    const receive = (event: MessageEvent) => {
      // allow-scripts without allow-same-origin gives the frame an opaque origin.
      if (
        closed ||
        !frame.current ||
        event.source !== frame.current.contentWindow ||
        event.origin !== "null" ||
        event.data?.code !== code
      )
        return;
      const message = event.data;
      if (message.type === "arcade:exit") {
        closed = true;
        exit();
      } else if (message.type === "arcade:finish") {
        if (!validResult(message)) return fail();
        const { stars, score, unit } = message;
        closed = true;
        finish({ stars, score, unit, ...(validFeats(message.feats) ? { feats: message.feats } : {}), ...(validPreview(message.preview) ? { preview: message.preview } : {}) });
      } else if (message.type === "arcade:controls") {
        setReady(true);
        if (validControls(message)) setControls(message);
      } else if (message.type === "arcade:guided") {
        guided();
      } else if (message.type === "arcade:playing" && !startedPlaying) {
        startedPlaying = true;
        playing();
      } else if (message.type === "arcade:error") {
        fail();
      }
    };
    window.addEventListener("message", receive);
    const startedAt = performance.now();
    import("./stageDocument")
      .then(({ stageDocument }) =>
        stageDocument({
          code,
          ...initial,
          parentOrigin: window.location.origin,
          safeTop: safeTop(),
        }),
      )
      .then((doc) => {
        if (!closed) setHtml(doc);
      }, (error) => {
        if (closed) return;
        // 스테이지 파일도 배포마다 바뀐다. 실행 중 오류와 오프라인 안내는 게임에서 처리한다.
        if (navigator.onLine === false) return fail("offline-load");
        setLoadError(new ScreenLoadError(error, startedAt));
      });
    return () => {
      closed = true;
      window.removeEventListener("message", receive);
    };
  }, [code, initial]);

  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage({ type: "arcade:sound", code, sound }, "*");
  }, [code, ready, sound]);

  useEffect(() => {
    const el = frame.current;
    if (hold || !ready || !el) return;
    if (initial.hold) el.contentWindow?.postMessage({ type: "arcade:begin" }, "*");
    el.focus({ preventScroll: true });
  }, [initial.hold, hold, ready]);

  useEffect(() => {
    const el = frame.current;
    if (!el || !window.ResizeObserver) return;
    const observer = new ResizeObserver(() => sizeStage(el));
    observer.observe(el);
    return () => observer.disconnect();
  }, [html, failure]);

  const { t, lang } = gameCopy(initial.language);
  if (loadError) throw loadError;
  if (failure === "offline-load" || failure === "offline-game")
    return (
      <section className="ga-offline" lang={lang} role="alert">
        <img src="/v8/confirmed/offline.webp" alt="" />
        <h1>{t("offline")}</h1>
        <p>{t("offlineHint")}</p>
        <button className="v-btn" type="button" onClick={() => {
          if (!navigator.onLine) return;
          // WebKit은 같은 문서에서 실패한 import를 다시 요청하지 않을 수 있다.
          if (failure === "offline-load") reloadScreen(false);
          else onRetry();
        }}>{t("retry")}</button>
      </section>
    );
  if (failure)
    return (
      <section lang={lang} role="alert">
        <p>{t("failed")}</p>
        <button type="button" onClick={onExit}>
          {t("toMap")}
        </button>
      </section>
    );
  return (
    <div className="ga-stage">
      {html && <iframe
        ref={frame}
        onLoad={(e) => sizeStage(e.currentTarget)}
        inert={hold}
        title={t("frame", code)}
        sandbox="allow-scripts"
        srcDoc={html}
        style={{ display: "block", border: 0, width: "100%", height: "100%" }}
      />}
      {/* 게임이 다 그려질 때까지 빈 틀을 가린다. 흰 로딩 화면은 오래 걸릴 때만 나온다. */}
      <div className="ga-wait" data-done={ready || undefined}>
        {!ready && !hold && (
          <div role="status" lang={lang} className="ga-loading" data-node-id="3188:14254">
            <img src="/v8/confirmed/loading-popo.webp" alt="" />
            <strong>{t("didYouKnow")}</strong>
            <p>{t("cardTip")}</p>
          </div>
        )}
      </div>
      {controls && !hold && <KeyboardGuide {...controls} language={initial.language} />}
    </div>
  );
}
