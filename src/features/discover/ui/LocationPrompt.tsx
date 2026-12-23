import { useEffect, useRef, useState } from "react";
import { useGameStore } from "../../progress";
import { requestLocation, type LocationIssue } from "../model/location";
import type { Fix } from "../model/streetMap";
import "./locationPrompt.scss";

type Props = {
  follow?: boolean;
  close: () => void;
  locate: (fix: Fix) => void;
};

const messages = {
  ask: ["지도에 내 위치를 표시할까요?", "내 위치를 누를 때만 기기 위치를 한 번 확인해요. 좌표는 저장하지 않아요. 화면에 보이는 지역의 지도 이미지를 OpenStreetMap에 요청해요."],
  pending: ["위치를 확인하고 있어요", "브라우저에서 위치 권한을 요청하면 허용해 주세요."],
  denied: ["위치 접근이 차단됐어요", "기기 위치 서비스와 브라우저의 사이트 위치 권한을 확인해 주세요."],
  missing: ["위치를 못 찾고 있어요", "건물 안이나 지하에서는 신호가 약할 수 있어요."],
  timeout: ["위치 확인 시간이 초과됐어요", "신호가 잘 잡히는 곳에서 다시 시도해 주세요."],
  unsupported: ["위치 기능을 사용할 수 없어요", "이 브라우저에서는 위치 확인을 지원하지 않아요."],
  insecure: ["보안 연결이 필요해요", "HTTPS로 접속한 뒤 다시 시도해 주세요."],
};

export function LocationPrompt({ close, locate, follow }: Props) {
  const { state, update } = useGameStore();
  const [step, setStep] = useState<"ask" | "pending" | LocationIssue>(!follow && state.location ? "pending" : "ask");
  const dialog = useRef<HTMLDialogElement>(null);
  const mounted = useRef(false);
  const started = useRef(false);
  const remember = useRef(state.location);
  const [heading, description] = messages[step];

  useEffect(() => {
    const element = dialog.current!;
    mounted.current = true;
    if (element.showModal) element.showModal();
    else element.open = true;
    return () => {
      mounted.current = false;
      element.close?.();
    };
  }, []);

  useEffect(() => {
    if (step !== "pending" || started.current) return;
    started.current = true;
    // getCurrentPosition은 취소 API가 없어 닫힌 화면에 도착한 응답을 버린다.
    requestLocation(
      (fix) => {
        if (!mounted.current) return;
        if (remember.current && !state.location) update({ location: true });
        locate(fix);
      },
      (issue) => {
        if (mounted.current) setStep(issue);
      },
    );
  }, [step, state.location, update, locate]);

  function find(skipIntro: boolean) {
    remember.current = skipIntro;
    started.current = false;
    setStep("pending");
  }

  return (
    <dialog
      ref={dialog}
      className="rm-dialog dm-location-consent"
      aria-labelledby="location-request"
      aria-describedby="location-description"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section>
        <img
          src={`/v8/confirmed/${step === "denied" ? "location-sleeping" : "location-confused"}.webp`}
          alt=""
        />
        <h2 id="location-request" aria-live="polite">{heading}</h2>
        <p id="location-description">{follow && step === "ask" ? "지도를 움직이거나 발견 화면을 떠날 때까지 포포가 내 위치를 따라가요. 좌표는 저장하지 않아요. 보이는 지역의 지도 이미지는 OpenStreetMap에서 받아요." : description}</p>
        {step === "ask" ? (
          <>
            <button className="v-btn" onClick={() => find(false)}>{follow ? "이 화면에서 위치 따라가기" : "이번만 확인"}</button>
            {!follow && <button className="v-btn soft" onClick={() => find(true)}>다음부터 안내 생략하고 확인</button>}
          </>
        ) : step !== "pending" && step !== "insecure" && step !== "unsupported" && (
          <button className="v-btn" onClick={() => find(remember.current)}>다시 찾기</button>
        )}
        <button className="dm-cancel" onClick={close}>
          {step === "pending" ? "취소" : "지도에서 직접 보기"}
        </button>
      </section>
    </dialog>
  );
}
