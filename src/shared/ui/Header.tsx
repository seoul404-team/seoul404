import { type ReactNode } from "react";
import { useBack } from "../navigation/useBack";

export function Header({ title, back, onBack, right, backLabel = "뒤로" }: {
  title: string;
  back: string;
  onBack?: () => void;
  backLabel?: string;
  right?: ReactNode;
}) {
  const goBack = useBack(back);
  return (
    <header className="v-header">
      <button type="button" aria-label={backLabel} onClick={onBack ?? goBack}>
        <span className="v-back" aria-hidden="true" />
      </button>
      <h1>{title}</h1>
      <div>{right}</div>
    </header>
  );
}
