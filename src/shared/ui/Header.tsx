import { type ReactNode } from "react";
import { useNavigate } from "react-router";

export function Header({ title, back, right }: { title: string; back: string; right?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="v-header">
      <button
        type="button"
        aria-label="뒤로"
        onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(back, { replace: true }))}
      >
        <span />
      </button>
      <h1>{title}</h1>
      <div>{right}</div>
    </header>
  );
}
