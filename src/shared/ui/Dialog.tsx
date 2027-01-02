import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type SyntheticEvent } from "react";
import { leaveSheet } from "./sheetExit";

export function closeOnEscape(close: () => void, onOtherKey?: (event: KeyboardEvent<HTMLElement>) => void) {
  return (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return onOtherKey?.(event);
    if (event.nativeEvent.isComposing || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };
}

export function useModal(close: () => void, onOtherKey?: (event: KeyboardEvent<HTMLElement>) => void, sheet = false) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.showModal) el.showModal();
    else el.open = true;
    return () => {
      if (sheet) leaveSheet(el);
      el.close?.();
    };
  }, [sheet]);
  function onCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    close();
  }
  return { ref, onCancel, onKeyDown: closeOnEscape(close, onOtherKey) };
}

export function Dialog({
  children,
  close,
  kind = "sheet",
  label,
  closeLabel = "닫기",
}: {
  children: ReactNode;
  close: () => void;
  kind?: "sheet" | "intro" | "unlock";
  label: string;
  closeLabel?: string;
}) {
  const modal = useModal(close, undefined, kind === "sheet");
  return (
    <dialog
      {...modal}
      className={"rm-dialog rm-" + kind}
      aria-label={label}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <article>
        {kind === "sheet" && <button className="rm-handle" aria-label={closeLabel} onClick={close} />}
        {children}
      </article>
    </dialog>
  );
}
