import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";

export function TripDates() {
  const { state, update } = useGameStore();
  const nav = useNavigate();
  const [start, setStart] = useState(state.trip?.start ?? "");
  const [end, setEnd] = useState(state.trip?.end ?? "");
  return (
    <div className="rm-page">
      <Header title="여행 날짜" back={paths.base} />
      <form
        className="rm-dates"
        onSubmit={(e) => {
          e.preventDefault();
          update({ trip: { start, end } });
          nav(paths.base, { replace: true });
        }}
      >
        <label>
          시작일
          <input required type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          종료일
          <input required type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <div className="rm-buttons">
          <Link className="v-btn soft" to={paths.base} replace>
            취소
          </Link>
          <button type="submit" className="v-btn">
            저장
          </button>
        </div>
      </form>
    </div>
  );
}
