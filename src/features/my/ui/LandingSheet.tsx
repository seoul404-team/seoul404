import { LineIcon } from "../../../shared/ui/LineIcon";
import { useState } from "react";
import { Dialog } from "../../../shared/ui/Dialog";
import { popoTheme } from "../../../shared/assets/popo";
import type { myCopy } from "../data/copy";

const pad = (n: number) => String(n).padStart(2, "0");

export function LandingSheet({ copy, start, color, select, close }: {
  copy: ReturnType<typeof myCopy>;
  start: string;
  color: number;
  select: (value: string) => void;
  close: () => void;
}) {
  const now = new Date();
  const today = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join("-");
  const [picked, pick] = useState(start);
  const [month, setMonth] = useState(() => new Date((start || today).slice(0, 7) + "-01T12:00:00"));
  const [todayLabel, clear, prevYear, nextYear, prevMonth, nextMonth] = copy.calendar;
  const first = month.getDay();
  const last = new Date(month);
  last.setMonth(last.getMonth() + 1, 0);
  const prefix = String(month.getFullYear()).padStart(4, "0") + "-" + pad(month.getMonth() + 1);
  const weekday = new Intl.DateTimeFormat(copy.lang, { weekday: "short" });
  const move = (delta: number) => {
    const next = new Date(month);
    next.setMonth(next.getMonth() + delta);
    setMonth(next);
  };
  const offset = (month.getFullYear() - 1) * 12 + month.getMonth();
  return (
    <Dialog label={copy.landingDate} closeLabel={copy.back} close={close}>
      <div className="pr-calendar" style={popoTheme(color)}>
        <header>
          <h2>{copy.landingDate}</h2>
          <button type="button" onClick={() => pick("")} disabled={!picked}>{clear}</button>
        </header>
        <div className="pr-month">
          <button type="button" disabled={offset < 12} aria-label={prevYear} onClick={() => move(-12)}><LineIcon name="chevrons-left" /></button>
          <button type="button" disabled={!offset} aria-label={prevMonth} onClick={() => move(-1)}><LineIcon name="chevron-left" /></button>
          <strong aria-live="polite">{month.toLocaleDateString(copy.lang, { year: "numeric", month: "long" })}</strong>
          <button type="button" disabled={offset === 9999 * 12 - 1} aria-label={nextMonth} onClick={() => move(1)}><LineIcon name="chevron-right" /></button>
          <button type="button" disabled={month.getFullYear() === 9999} aria-label={nextYear} onClick={() => move(12)}><LineIcon name="chevrons-right" /></button>
        </div>
        <div className="pr-days">
          {Array.from({ length: 7 }, (_, i) => <small key={i}>{weekday.format(new Date(2024, 0, 7 + i))}</small>)}
          {Array.from({ length: last.getDate() }, (_, i) => {
            const day = prefix + "-" + pad(i + 1);
            return (
              <button type="button" key={day} style={i ? undefined : { gridColumnStart: first + 1 }}
                aria-label={day} aria-current={day === today ? "date" : undefined}
                aria-pressed={picked === day} onClick={() => pick(day)}>{i + 1}</button>
            );
          })}
        </div>
        <footer>
          <button type="button" className="v-btn soft" onClick={() => {
            pick(today);
            setMonth(new Date(today.slice(0, 7) + "-01T12:00:00"));
          }}>{todayLabel}</button>
          <button type="button" className="v-btn" onClick={() => { select(picked); close(); }}>{copy.done}</button>
        </footer>
      </div>
    </Dialog>
  );
}
