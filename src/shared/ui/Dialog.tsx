import { useEffect, useRef, type ReactNode } from "react";

export function Dialog({
  children,
  close,
  kind = "sheet",
  label,
}: {
  children: ReactNode;
  close: () => void;
  kind?: "sheet" | "intro" | "unlock";
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.showModal) el.showModal();
    else el.open = true;
    return () => el?.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"rm-dialog rm-" + kind}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        {kind === "sheet" && <button className="rm-handle" aria-label="닫기" onClick={close} />}
        {children}
      </article>
    </dialog>
  );
}
