import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useEffect, useRef, useState } from "react";
import { useGameStore } from "../../progress";
import { requestLocation, type LocationIssue } from "../model/location";
import { useMapSize } from "../hooks/useMapSize";
import { atTileZoom, tileSize, visibleTiles, type Fix, type View } from "../model/streetMap";
import { locationPopo, mapIcon } from "./mapArt";
import "./locationPrompt.scss";

type Props = {
  close: () => void;
  locate: (fix: Fix) => void;
} & ({
  follow: true;
  resume?: boolean;
  preview: View;
  locateOnce: (fix: Fix) => void;
  onFailure: () => void;
} | {
  follow?: false;
  resume?: never;
  preview?: never;
  locateOnce?: never;
  onFailure?: never;
});

const messages = {
  ask: ["지도에 내 위치를 표시할까요?", "내 위치를 누를 때만 기기 위치를 한 번 확인해요. 좌표는 저장하지 않아요. 화면에 보이는 지역의 지도 이미지를 OpenStreetMap에 요청해요."],
  pending: ["위치를 확인하고 있어요", "브라우저에서 위치 권한을 요청하면 허용해 주세요."],
  denied: ["위치 접근이 차단됐어요", "기기 위치 서비스와 브라우저의 사이트 위치 권한을 확인해 주세요."],
  missing: ["위치를 못 찾고 있어요", "건물 안이나 지하에서는 신호가 약할 수 있어요."],
  timeout: ["위치 확인 시간이 초과됐어요", "신호가 잘 잡히는 곳에서 다시 시도해 주세요."],
  unsupported: ["위치 기능을 사용할 수 없어요", "이 브라우저에서는 위치 확인을 지원하지 않아요."],
  insecure: ["보안 연결이 필요해요", "HTTPS로 접속한 뒤 다시 시도해 주세요."],
};

// 사용자가 보고 있던 지도 일부로 예시를 보여 준다. 동의 전에는 위치를 조회하지 않는다.
const locationPreviewSize = { width: 290, height: 150 };
function LocationPreview({ view }: { view: View }) {
  const { tr } = useDiscoveryCopy();
  const { ref, size } = useMapSize(locationPreviewSize);
  return <div ref={ref} className="dm-location-preview">
    {visibleTiles(atTileZoom(view), size).map(({ src, top, left }) =>
      <img key={src} src={src} crossOrigin="anonymous" alt="" width={tileSize} height={tileSize}
        style={{ left, top }} draggable={false} onError={e => { e.currentTarget.hidden = true; }} />
    )}
    <span>{tr("위치 표시 예시")}</span>
  </div>;
}

export function LocationPrompt({ close, locate, follow, resume, preview, locateOnce, onFailure }: Props) {
  const { tr, lang } = useDiscoveryCopy();
  const { state, update } = useGameStore();
  const [step, setStep] = useState<"ask" | "pending" | LocationIssue>((follow ? resume : state.location) ? "pending" : "ask");
  const dialog = useRef<HTMLDialogElement>(null);
  const mounted = useRef(false);
  const started = useRef(false);
  const mode = useRef<"once" | "follow" | "remember">(resume ? "follow" : "once");
  const [help, setHelp] = useState(false);
  const denied = follow && step === "denied";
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
        if (mode.current === "remember" && !state.location) update({ location: true });
        if (follow && mode.current === "once") locateOnce(fix);
        else locate(fix);
      },
      (issue) => {
        if (!mounted.current) return;
        onFailure?.();
        setStep(issue);
      },
    );
  }, [step, state.location, update, locate, follow, locateOnce, onFailure]);

  function find(choice: typeof mode.current) {
    mode.current = choice;
    started.current = false;
    setStep("pending");
  }

  return (
    <dialog lang={lang}
      ref={dialog}
      className="rm-dialog dm-location-consent"
      data-step={follow ? step : undefined}
      aria-labelledby="location-request"
      aria-describedby="location-description"
      onCancel={close}
      onKeyDown={event => event.stopPropagation()}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {follow && step === "ask" ? <section>
        <div className="dm-location-logo"><img src={mapIcon("peek")} alt="" /></div>
        <h2 id="location-request">{tr("서울404가 내 위치를 사용해도 될까요?")}</h2>
        <p id="location-description">
          {tr("지도를 옮기거나 발견 탭을 떠나면 위치 추적을 멈춰요. 좌표는 저장하지 않아요.")}<br />
          {tr("허용하지 않아도 지도를 볼 수 있어요.")}
        </p>
        <LocationPreview view={preview} />
        <button onClick={() => find("once")}>{tr("한 번 허용")}</button>
        <button onClick={() => find("follow")}>{tr("앱을 사용하는 동안 허용")}</button>
        <button onClick={() => { onFailure(); setStep("denied"); }}>{tr("허용 안 함")}</button>
      </section> : denied ? <section>
        <div className="dm-location-popo"><img src={locationPopo.denied} alt="" /></div>
        <h2 id="location-request" aria-live="polite">{tr("위치가 꺼져 있어요")}</h2>
        <p id="location-description" aria-live="polite">
          {help ? <>{tr("기기의 위치 서비스를 켜고 브라우저의 사이트 설정에서")}<br />{tr("서울404의 위치 접근을 허용해 주세요.")}</> :
            tr("설정에서 켜면 지도에서 내 위치가 보여요")}
        </p>
        <button className="v-btn" onClick={() => {
          if (help) setStep("ask");
          setHelp(!help);
        }}>
          {tr(help ? "권한 다시 선택하기" : "설정 안내 열기")}
        </button>
        <button className="dm-location-close" aria-label={tr("지도에서 직접 보기")} onClick={close}>
          <img src={mapIcon("close")} alt="" />
        </button>
      </section> : <section>
        <div className="dm-location-popo"><img src={step === "denied" ? locationPopo.denied : locationPopo.ask} alt="" /></div>
        <h2 id="location-request" aria-live="polite">{tr(heading)}</h2>
        <p id="location-description">{follow && step === "missing" ?
          <>{tr("건물 안이나 지하에서는 잘 안 잡혀요.")}<br />{tr("밖으로 나가서 다시 찾아봐요.")}</> : tr(description)}</p>
        {step === "ask" ? (
          <>
            <button className="v-btn" onClick={() => find("once")}>{tr("이번만 확인")}</button>
            <button className="v-btn soft" onClick={() => find("remember")}>{tr("다음부터 안내 생략하고 확인")}</button>
          </>
        ) : step !== "pending" && step !== "insecure" && step !== "unsupported" && (
          <button className="v-btn" onClick={() => find(mode.current)}>{tr("다시 찾기")}</button>
        )}
        <button className={follow && step !== "pending" ? "v-btn soft" : "dm-cancel"} onClick={close}>
          {tr(step === "pending" ? "취소" : "지도에서 직접 보기")}
        </button>
      </section>}
    </dialog>
  );
}
