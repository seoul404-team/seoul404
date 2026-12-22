import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";
import "./locationPrompt.scss";

type Props = {
  close: () => void;
  locate: () => void;
  unavailable?: boolean;
};

// V8 2-7 · 시안의 권한 알림만 재현합니다. 실제 기기 위치는 요청하지 않습니다.
function LocationConsent({
  close,
  allow,
  deny,
}: {
  close: () => void;
  allow: (remember: boolean) => void;
  deny: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    if (element.showModal) element.showModal();
    else element.open = true;
    return () => element.close?.();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="rm-dialog dm-location-consent"
      aria-labelledby="location-request"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section>
        <svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64">
          <path d="M0 0L64 64M64 0L0 64" stroke="#c7c7cc" />
          <rect
            x=".75"
            y=".75"
            width="62.5"
            height="62.5"
            rx="14.25"
            fill="none"
            stroke="#d1d1d4"
            strokeWidth="1.5"
          />
        </svg>
        <h2 id="location-request">'서울404'이(가) 사용자의 위치를 사용하도록 허용하겠습니까?</h2>
        <p>
          서울 지도에서 내 위치를 보여줄 때만 써요.
          <br />
          허용하지 않아도 모두 볼 수 있어요.
        </p>
        <div className="dm-location-preview">
          <svg aria-hidden="true" width="290" height="120" viewBox="0 0 290 120">
            <path d="M0 0L290 120M290 0L0 120" stroke="#c7c7cc" />
          </svg>
          <span>지도 미리 보기</span>
          <strong>정확한 위치: 켬</strong>
        </div>
        <button type="button" onClick={() => allow(false)}>
          한 번 허용
        </button>
        <button type="button" onClick={() => allow(true)}>
          앱을 사용하는 동안 허용
        </button>
        <button type="button" onClick={deny}>
          허용 안 함
        </button>
      </section>
    </dialog>
  );
}

// V8 2-8, 2-9 · 지도 위에 안내를 띄운 동안에도 하단 탭으로 이동할 수 있습니다.
export function LocationPrompt({ close, locate, unavailable }: Props) {
  const { state, update } = useGameStore();
  const [step, setStep] = useState<"ask" | "missing" | "off" | "locate">(() =>
    state.location ? findResult() : "ask",
  );
  const located = useRef(false);
  useEffect(() => {
    if (step !== "locate" || located.current) return;
    located.current = true;
    locate();
  }, [step, locate]);
  function findResult() {
    return (unavailable ?? navigator.onLine === false) ? "missing" : "locate";
  }
  function find() {
    setStep(findResult());
  }
  if (step === "locate") return null;
  if (step === "ask") {
    return (
      <LocationConsent
        close={close}
        allow={(remember) => {
          if (remember) update({ location: true });
          find();
        }}
        deny={() => {
          update({ location: false });
          setStep("off");
        }}
      />
    );
  }
  const off = step === "off";
  return (
    <div
      className="dm-location-issue"
      data-node-id={off ? "3188:12100" : "3188:12072"}
      role="dialog"
      aria-labelledby="location-issue"
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section data-state={step}>
        <div className="dm-location-popo">
          <img src={`/v8/confirmed/${off ? "location-sleeping" : "location-confused"}.webp`} alt="" />
          <span aria-hidden="true">{off ? "Z z" : "?"}</span>
        </div>
        <h2 id="location-issue">{off ? "위치가 꺼져 있어요" : "위치를 못 찾고 있어요"}</h2>
        {off ? (
          <>
            <p>설정에서 켜면 지도에서 내 위치가 보여요</p>
            <Link className="v-btn" to={paths.location} onClick={close} autoFocus>
              설정 열기
            </Link>
          </>
        ) : (
          <>
            <p>
              건물 안이나 지하에서는 잘 안 잡혀요.
              <br />
              밖으로 나가서 다시 찾아봐요.
            </p>
            <button className="v-btn" type="button" onClick={find} autoFocus>
              다시 찾기
            </button>
            <button className="v-btn soft" type="button" onClick={close}>
              지도에서 직접 보기
            </button>
          </>
        )}
      </section>
    </div>
  );
}
