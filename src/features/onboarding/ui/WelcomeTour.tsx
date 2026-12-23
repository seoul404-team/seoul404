import { useLayoutEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";
import { welcomeCopy } from "../model/copy";
import { tourPages, type TourPage } from "./TourScene";

export function WelcomeTour({ page }: { page: TourPage }) {
  const { state, update } = useGameStore();
  const navigate = useNavigate();
  const pane = useRef<HTMLDialogElement>(null);
  const index = tourPages.indexOf(page);
  useLayoutEffect(() => {
    const dialog = pane.current;
    if (!dialog) return;
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    dialog.querySelector<HTMLButtonElement>(".pr-bubble")?.focus();
    return () => dialog.close?.();
  }, [page]);

  const copy = welcomeCopy(state.language);
  const [title, text] = copy.tour[index];
  function finish() {
    if (!state.onboarded) update({ onboarded: true, welcomeStep: undefined });
    navigate(paths.discover, { replace: true });
  }
  function advance() {
    const next = tourPages[index + 1];
    if (!next) return finish();
    if (!state.onboarded) update({ welcomeStep: next });
    navigate(paths[next], { replace: true, state: { welcomeTour: true } });
  }
  return (
    <dialog
      ref={pane}
      className="pr-tour"
      data-page={page}
      lang={copy.lang}
      onCancel={finish}
      aria-label={copy.guide}
    >
      <button className="pr-skip" onClick={finish}>
        SKIP
      </button>
      <button type="button" className="pr-bubble" onClick={advance}>
        <span>{copy.popo}</span>
        <span>
          {index + 1} / {tourPages.length}
        </span>
        <strong>{title}</strong>
        <span>{text}</span>
      </button>
    </dialog>
  );
}
