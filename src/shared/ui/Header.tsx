import { type ReactNode } from "react";
import { useBack } from "../navigation/useBack";

export function Header({ title, back, right }: { title: string; back: string; right?: ReactNode }) {
  const goBack = useBack(back);
  return (
    <header className="v-header">
      <button type="button" aria-label="뒤로" onClick={goBack}>
        <span />
      </button>
      <h1>{title}</h1>
      <div>{right}</div>
    </header>
  );
}
