import { useMemo } from "react";
import "../rewards.scss";
import { Link, Navigate, useParams } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { chapters, games } from "../../games";
import { finishComic, useGameStore } from "../../progress";

export function Comic() {
  const c = Number(useParams().chapterId);
  const redirectState = useMemo(() => ({ chapter: c }), [c]);
  const { completed, nextAfter, stamps } = useGameStore();
  if (!chapters[c - 1]) return <Missing />;
  if (!stamps.includes(c)) return <Navigate replace to={paths.gameList} state={redirectState} />;
  const done = completed === games.length;
  const next = nextAfter(games.filter((g) => g.chapter === c).at(-1)!.code);
  const goal = games.find((g) => g.code === next)!;
  const area = chapters[goal.chapter - 1];
  const dialogue = [
    chapters[c - 1] + " 데이터 다 모았다!",
    "어? 신호가 또 잡혀.",
    done ? "이제 돌아갈 수 있어!" : c === 2 ? "저기 높은 건물들 쪽이야" : "저쪽에서 빛이 보여!",
    done
      ? "서울, 잊지 않을게!"
      : "다음은 " + area + ([1, 2, 3].includes(goal.chapter) ? "이야" : "야") + ", 가자!",
  ];
  const target = done ? paths.ending : paths.exploration;
  return (
    <div className="ga-comic" data-node-id={c === 1 ? "3188:12227" : undefined}>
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
        aria-label={done ? "엔딩으로 이동" : area + " 탐사 열기"}
      >
        {c === 1 ? (
          <img className="ga-confirmed-comic" src="/v8/confirmed/comic-namsan.webp" alt="돈까스 가게, 남산길, 케이블카를 지나 모험을 이어가는 포포" />
        ) : dialogue.map((line, i) => (
          <section key={i}>
            <img src={"/v8/comic-" + (i + 1) + ".webp"} alt="" />
            <img src={"/v8/" + ["wave", "alert", "gaze", "leap"][i] + ".svg"} alt="" />
            <p>{line}</p>
          </section>
        ))}
      </Link>
    </div>
  );
}
