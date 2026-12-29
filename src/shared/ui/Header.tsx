import { type ReactNode } from "react";
import { useBack } from "../navigation/useBack";

export function Header({ title, back, right, backLabel = "뒤로" }: { backLabel?: string; title: string; back: string; right?: ReactNode }) {
  const goBack = useBack(back);
  return (
    <header className="v-header">
      <button type="button" aria-label={backLabel} onClick={goBack}>
        <span className="v-back" aria-hidden="true" />
      </button>
      <h1>{title}</h1>
      <div>{right}</div>
    </header>
  );
}
