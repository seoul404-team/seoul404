import { useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";
import { welcomeCopy } from "../model/copy";
import { tourSteps, type TourPage } from "../model/tour";

type Hole = { x: number; y: number; width: number; height: number; rx: number };

// 하단 탭은 밝히지 않는다.
const floor = 840;

// 프레임이 축소되어도 맞도록 실제 요소의 위치를 430 × 932 좌표로 바꾼다.
function measure(dialog: HTMLElement, targets: string[], pad = 0): Hole[] {
  const frame = dialog.getBoundingClientRect();
  const scale = frame.width / dialog.offsetWidth || 1;
  return targets.flatMap((name) => {
    const target = document.querySelector(`[data-tour="${name}"]`);
    if (!target) return [];
    // 지도 핀의 이름은 버튼 밖으로 나오므로 함께 잰다.
    const rects = [target, ...target.querySelectorAll(":scope > small")].map((node) => node.getBoundingClientRect());
    const x = (Math.min(...rects.map(({ left }) => left)) - frame.left) / scale - pad;
    const y = (Math.min(...rects.map(({ top }) => top)) - frame.top) / scale - pad;
    const right = (Math.max(...rects.map(({ right }) => right)) - frame.left) / scale + pad;
    const bottom = Math.min(floor, (Math.max(...rects.map(({ bottom }) => bottom)) - frame.top) / scale + pad);
    const height = Math.max(0, bottom - y);
    const radius = pad ? 16 : parseFloat(getComputedStyle(target).borderRadius) || 0;
    return [{ x, y, width: right - x, height, rx: Math.min(radius, height / 2) }];
  });
}

export function WelcomeTour({ page }: { page: TourPage }) {
  const { state, update } = useGameStore();
  const { state: view } = useLocation();
  const navigate = useNavigate();
  const pane = useRef<HTMLDialogElement>(null);
  const [holes, setHoles] = useState<Hole[]>([]);
  const step = tourSteps.find(({ id, page: at }) => at === page && id === view?.tourStep)
    ?? tourSteps.find(({ page: at }) => at === page)!;
  const index = tourSteps.indexOf(step);

  useLayoutEffect(() => {
    const dialog = pane.current;
    if (!dialog) return;
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    return () => dialog.close?.();
  }, []);

  // 화면 로딩과 시트가 열리는 움직임까지 따라간다.
  useLayoutEffect(() => {
    const dialog = pane.current!;
    dialog.querySelector<HTMLButtonElement>(".pr-bubble")?.focus();
    let last = "";
    let frame = 0;
    const follow = () => {
      const next = measure(dialog, step.targets, step.pad);
      const key = JSON.stringify(next);
      if (key !== last) setHoles(next);
      last = key;
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const copy = welcomeCopy(state.language);
  const [title, text] = copy.tour[step.id];
  const top = Math.min(...holes.map(({ y }) => y));
  const bottom = Math.max(...holes.map(({ y, height }) => y + height));
  // 아래에 자리가 없을 때만 위에 둔다. 위도 좁으면 아래를 쓴다.
  const below = !holes.length || bottom < 600 || top < 230;

  function finish() {
    if (!state.onboarded) update({ onboarded: true, welcomeStep: undefined });
    navigate(paths.discover, { replace: true });
  }
  function advance() {
    const next = tourSteps[index + 1];
    if (!next) return finish();
    // 가이드는 저장 단계에 없으므로, 여기서 멈추면 다음에 발견부터 다시 안내한다.
    if (!state.onboarded && next.page !== page && next.page !== "guides") update({ welcomeStep: next.page });
    navigate(paths[next.page], { replace: true, state: { welcomeTour: true, tourStep: next.id, ...next.view } });
  }
  return (
    <dialog
      ref={pane}
      className="pr-tour"
      data-step={step.id}
      data-side={below ? "below" : "above"}
      lang={copy.lang}
      onCancel={finish}
      onClick={advance}
      aria-label={copy.guide}
    >
      <svg className="pr-shade" viewBox="0 0 430 932" aria-hidden="true">
        <mask id="tour-holes">
          <rect width="430" height="932" fill="white" />
          {holes.map((hole, i) => <rect key={i} {...hole} fill="black" />)}
        </mask>
        <rect width="430" height="932" mask="url(#tour-holes)" />
      </svg>
      <button
        type="button"
        className="pr-skip"
        onClick={(event) => {
          event.stopPropagation();
          finish();
        }}
      >
        SKIP
      </button>
      {/* 누르면 바탕과 똑같이 dialog의 onClick에서 다음으로 넘어간다. */}
      <button
        type="button"
        className="pr-bubble"
        style={!holes.length ? undefined : below ? { top: bottom + 24 } : { top: "auto", bottom: 932 - top + 16 }}
      >
        <span>{copy.popo}</span>
        <span>
          {index + 1} / {tourSteps.length}
        </span>
        <strong>{title}</strong>
        <span>{text}</span>
      </button>
    </dialog>
  );
}
