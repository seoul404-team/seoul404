import { useEffect, useEffectEvent, useRef, useState } from "react";

type Result = { stars: number; score: number; unit: string; preview?: string };

export function validPreview(value: unknown): value is string {
  return typeof value === "string" && value.length <= 350000 &&
    /^data:image\/(webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

type GameEngineProps = {
  code: string;
  number?: string;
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

// A new route owns a fresh canvas and input listeners, even for a replay.
export function GameEngine(props: GameEngineProps) {
  const [attempt, setAttempt] = useState(0);
  return <Stage key={`${props.code}:${attempt}`} {...props} onRetry={() => setAttempt((n) => n + 1)} />;
}

function Stage({
  code,
  number = code,
  onFinish,
  onExit,
  onRetry,
  colorIndex = 0,
  bestScore = 0,
  sound = true,
  showTutorial = true,
}: GameEngineProps & { onRetry: () => void }) {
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
        finish({ stars, score, unit, ...(validPreview(message.preview) ? { preview: message.preview } : {}) });
      } else if (message.type === "arcade:error") {
        fail();
      }
    };
    window.addEventListener("message", receive);
    import("./stageDocument")
      .then(({ stageDocument }) =>
        stageDocument({
          code,
          number,
          parentOrigin: window.location.origin,
          showTutorial,
          colorIndex:
            Number.isInteger(colorIndex) && colorIndex >= 0 && colorIndex <= 4 ? colorIndex : 0,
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
  }, [code, number, colorIndex, sound, showTutorial, bestScore]);

  useEffect(() => {
    const el = frame.current;
    if (!el || !window.ResizeObserver) return;
    const observer = new ResizeObserver(() => sizeStage(el));
    observer.observe(el);
    return () => observer.disconnect();
  }, [html, failed]);

  if (failed && navigator.onLine === false)
    return (
      <section className="ga-offline" role="alert">
        <img src="/v8/confirmed/offline.webp" alt="" />
        <h1>신호가 끊겼냥</h1>
        <p>연결되면 바로 이어서 할 수 있어요</p>
        <button className="v-btn" type="button" onClick={onRetry}>다시 시도</button>
      </section>
    );
  if (failed)
    return (
      <section role="alert">
        <p>게임을 불러오지 못했어요.</p>
        <button type="button" onClick={onExit}>
          탐사 맵으로
        </button>
      </section>
    );
  if (!html)
    return (
      <div role="status" className="ga-loading" data-node-id="3188:14254">
        <img src="/v8/confirmed/loading-popo.webp" alt="" />
        <strong>알고 있었냥?</strong>
        <p>편의점에서 교통카드를 충전할 수 있어</p>
      </div>
    );
  return (
    <iframe
      ref={frame}
      onLoad={(e) => sizeStage(e.currentTarget)}
      title={number + " 미니게임"}
      sandbox="allow-scripts"
      srcDoc={html}
      style={{ display: "block", border: 0, width: "100%", height: "100%", flex: 1 }}
    />
  );
}
