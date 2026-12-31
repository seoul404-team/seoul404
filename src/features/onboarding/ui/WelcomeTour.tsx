import { useLayoutEffect } from "react";
import { useModal } from "../../../shared/ui/Dialog";
import { useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";
import { destination, Entry } from "../pages/Entry";
import { welcomeCopy } from "../model/copy";
import { tourPages, type TourPage } from "../model/tour";

type TourProps = { page: TourPage; onComplete: () => void };

export function WelcomeTour({ page, onComplete }: TourProps) {
  const { state } = useGameStore();
  // 이 탭이나 다른 탭에서 이미 완료했다면 이전 방문 기록의 안내를 다시 열지 않는다.
  const repeat = useLocation().state?.repeatTour;
  return state.onboarded && !repeat ? <Entry /> : <ActiveTour page={page} onComplete={onComplete} />;
}

function ActiveTour({ page, onComplete }: TourProps) {
  const { state, update } = useGameStore();
  const { state: view } = useLocation();
  const navigate = useNavigate();
  const modal = useModal(finish);
  const index = tourPages.indexOf(page);

  useLayoutEffect(() => {
    modal.ref.current?.querySelector<HTMLButtonElement>(".pr-bubble")?.focus();
  }, [page]);

  const copy = welcomeCopy(state.language);

  function finish() {
    if (view?.repeatTour) {
      navigate(destination(view.welcomeReturn), { replace: true });
      return;
    }
    onComplete();
    update({ onboarded: true, welcomeStep: undefined });
  }
  function advance() {
    const next = tourPages[index + 1];
    if (!next) return finish();
    if (!state.onboarded && !view?.repeatTour) update({ welcomeStep: next });
    navigate(paths[next], {
      replace: true,
      state: { welcomeTour: true, repeatTour: view?.repeatTour, welcomeReturn: view?.welcomeReturn },
    });
  }
  return (
    <dialog
      {...modal}
      className="pr-tour"
      data-side="above"
      lang={copy.lang}
      onClick={advance}
      aria-label={copy.guide}
    >
      <div className="pr-tab-frame" aria-hidden="true">
        <div className="pr-shade" style={{ left: `calc(var(--tab-gap) + var(--tab-width) * ${index})` }} />
      </div>
      <button
        type="button"
        className="v-skip"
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
      >
        <span>{copy.popo}</span>
        <span>
          {index + 1} / {tourPages.length}
        </span>
        <strong>{copy.tabs[page]}</strong>
        <span>{copy.tour[page]}</span>
      </button>
    </dialog>
  );
}
