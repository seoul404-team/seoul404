import { Link, Navigate, useParams } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { chapters, games } from "../../games";
import { finishComic, useGameStore } from "../../progress";

export function Comic() {
  const c = Number(useParams().chapterId);
  const { completed, next, stamps } = useGameStore();
  if (!chapters[c - 1]) return <Missing />;
  if (!stamps.includes(c)) return <Navigate replace to={paths.gameList} state={{ chapter: c }} />;
  const done = completed === games.length;
  const goal = games.find((g) => g.code === next)!;
  const area = chapters[goal.chapter - 1] ?? "보너스 게임";
  const dialogue = [
    chapters[c - 1] + " 데이터 다 모았다!",
    "어? 신호가 또 잡혀.",
    done ? "이제 돌아갈 수 있어!" : c === 2 ? "저기 높은 건물들 쪽이야" : "저쪽에서 빛이 보여!",
    done
      ? "서울, 잊지 않을게!"
      : "다음은 " + area + ([0, 1, 2, 3].includes(goal.chapter) ? "이야" : "야") + ", 가자!",
  ];
  const target = done ? paths.ending : paths.exploration;
  return (
    <div className="ga-comic">
      <Link
        replace
        onClick={() => finishComic(c)}
        to={target}
        state={{ code: next }}
        className="ga-skip"
      >
        SKIP
      </Link>
      <Link
        replace
        onClick={() => finishComic(c)}
        to={target}
        state={{ code: next }}
        className="ga-scenes"
      >
        {dialogue.map((line, i) => (
          <section key={i}>
            <img src={"/v8/comic-" + (i + 1) + ".webp"} alt="" />
            <img src={"/v8/" + ["wave", "alert", "gaze", "leap"][i] + ".svg"} alt="" />
            <p>{line}</p>
          </section>
        ))}
        <span>{done ? "탭하면 엔딩으로 이동해요" : "탭하면 " + area + " 탐사가 열려요"}</span>
      </Link>
    </div>
  );
}
