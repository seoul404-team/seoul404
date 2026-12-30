import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { chapters, games } from "../../games";
import { useGameStore } from "../../progress";
import { beats, seats, StampBoard, useStampTime } from "../../rewards";
import { baseCopy } from "../data/copy";

export function RecoveryBoard() {
  const { state, completed, cleared, stamps, next, pendingChapter } = useGameStore();
  const { t, label } = baseCopy(state.language);
  // 자주 여는 화면이라 "복구 중"은 건너뛰고 칩이 켜지는 순간부터 보여준다.
  const { time, moving } = useStampTime(true, beats.boot);
  const active = completed === games.length || pendingChapter ? undefined : next;
  return (
    <div className="rm-board" role="group" aria-label={t("board")}>
      <StampBoard time={time} moving={moving} next={active} stamps={stamps} cleared={cleared} color={state.color} />
      {chapters.map((area, i) => {
        const list = games.filter((g) => g.chapter === i + 1);
        const count = list.filter((g) => cleared(g.code)).length;
        const [x, y] = seats[i];
        return (
          <Link
            key={area}
            to={paths.gameList}
            state={{ chapter: i + 1 }}
            style={{ left: (x / 177) * 100 + "%", top: (y / 216) * 100 + "%" }}
            aria-label={label(area) + " " + t("games") + " " + count + " / " + list.length}
          >
            {label(area)}
          </Link>
        );
      })}
    </div>
  );
}
