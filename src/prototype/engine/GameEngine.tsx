import { useEffect, useEffectEvent, useRef, useState } from "react";

type Result = { stars: number; score: number; unit: string };

type GameEngineProps = {
  code: string;
  onFinish: (result: Result) => void;
  onExit: () => void;
  colorIndex?: number;
  sound?: boolean;
  bestScore?: number;
  showTutorial?: boolean;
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

function GameLoading() {
  return (
    <div className="ga-loading" role="status">
      <img src="/v8/excited.png" alt="" width="80" />
      게임을 준비하고 있어요…
    </div>
  );
}

// A new route owns a fresh canvas and input listeners, even for a replay.
export function GameEngine(props: GameEngineProps) {
  return <Stage key={props.code} {...props} />;
}

function Stage({
  code,
  onFinish,
  onExit,
  colorIndex = 0,
  bestScore = 0,
  sound = true,
  showTutorial = true,
}: GameEngineProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [html, setHtml] = useState("");
  const [failed, setFailed] = useState(false);
  const exit = useEffectEvent(onExit);
  const finish = useEffectEvent(onFinish);

  useEffect(() => {
    let closed = false;
    const fail = () => {
      if (!closed) setFailed(true);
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
        finish({ stars, score, unit });
      } else if (message.type === "arcade:error") {
        fail();
      }
    };
    window.addEventListener("message", receive);
    import("./stageDocument")
      .then(({ stageDocument }) =>
        stageDocument({
          code,
          parentOrigin: window.location.origin,
          showTutorial,
          colorIndex: Number.isInteger(colorIndex) && colorIndex >= 0 && colorIndex <= 4 ? colorIndex : 0,
          sound,
          bestScore: Number.isSafeInteger(bestScore) ? bestScore : 0,
        }),
      )
      .then((doc) => {
        if (!closed) setHtml(doc);
      }, fail);
    return () => {
      closed = true;
      window.removeEventListener("message", receive);
    };
  }, [code, colorIndex, sound, showTutorial, bestScore]);

  useEffect(() => {
    const el = frame.current;
    if (!el || !window.ResizeObserver) return;
    const observer = new ResizeObserver(() => sizeStage(el));
    observer.observe(el);
    return () => observer.disconnect();
  }, [html, failed]);

  if (failed)
    return (
      <section role="alert">
        <p>게임을 불러오지 못했어요.</p>
        <button type="button" onClick={onExit}>
          탐사 맵으로
        </button>
      </section>
    );
  if (!html) return <GameLoading />;
  return (
    <iframe
      ref={frame}
      onLoad={(e) => sizeStage(e.currentTarget)}
      title={code + " 미니게임"}
      sandbox="allow-scripts"
      srcDoc={html}
      style={{ display: "block", border: 0, width: "100%", height: "100%", flex: 1 }}
    />
  );
}
