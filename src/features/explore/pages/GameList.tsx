import "../explore.scss";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { useBack } from "../../../shared/navigation/useBack";
import { Stars } from "../../../shared/ui/Stars";
import { chapters, games, gameTitle, maxStars } from "../../games";
import { useGameStore } from "../../progress";
import { LockNotice } from "./LockNotice";

const districts = chapters.map((name, i) => ({
  name,
  chapter: i + 1,
  rows: games.filter((game) => game.chapter === i + 1),
}));
const bonus = { name: "보너스 게임", chapter: 0, rows: games.filter((game) => !game.chapter) };

export function GameList() {
  const { state: request } = useLocation();
  const back = useBack(paths.exploration);
  const { state, next, stars, stamps, canPlay, pendingChapter, completed } = useGameStore();
  const current = games.find((g) => g.code === next)!;
  const finished = completed === games.length;
  const available = districts.filter(({ rows }) => canPlay(rows[0].code));
  const locked = districts.slice(available.length);
  const requested = locked.find((d) => d.chapter === request?.chapter);
  const [notice, setNotice] = useState(requested?.rows[0]);
  const focus = useRef<HTMLElement>(null);
  const target = request?.chapter ?? current.chapter;

  useLayoutEffect(() => {
    focus.current?.scrollIntoView?.({ block: "nearest" });
  }, [target]);

  function group({ chapter, name, rows }: typeof bonus) {
    const total = rows.reduce((n, g) => n + (state.best[g.code] ?? 0), 0);
    const won = stamps.includes(chapter);
    return (
      <section
        key={chapter}
        ref={chapter === target ? focus : undefined}
        className={chapter ? "ga-chapter" : "ga-bonus"}
        aria-label={name}
      >
        <h2>
          {chapter > 0 && (won ? (
            <Link to={href.chapterClear(String(chapter))} aria-label={name + " 스탬프 보기"}>
              <img src={`/v8/stamp-${chapter}.webp`} alt="" />
            </Link>
          ) : <img src={`/v8/empty-${chapter}.webp`} alt="" />)}
          {name}
          <span>
            <img src="/v8/confirmed/star-small.webp" width="16" alt="별" /> {total} / {rows.length * 3}
          </span>
        </h2>
        {rows.map((game) =>
          canPlay(game.code) ? (
            <Link
              key={game.code}
              to={href.tutorial(game.code)}
              aria-current={chapter > 0 && game.code === next && !finished ? "step" : undefined}
            >
              {gameTitle(game)}
              {state.best[game.code]
                ? <Stars count={state.best[game.code]} />
                : <span>{chapter ? "지금 할 차례" : "해 보기"}</span>}
            </Link>
          ) : (
            <button key={game.code} aria-disabled="true" onClick={() => setNotice(game)}>
              {gameTitle(game)}
              <span>잠김</span>
            </button>
          ),
        )}
      </section>
    );
  }

  return (
    <div className="ga-list" data-node-id="3188:14674">
      <header>
        <button type="button" aria-label="뒤로" onClick={back}>
          <img src="/v8/travel/seoul-back.svg" width="24" alt="" />
        </button>
        <h1>게임 목록</h1>
        <span>
          <img src="/v8/confirmed/star-small.webp" width="22" alt="별" /> {stars} / {maxStars}
        </span>
      </header>
      <div className="ga-groups">
        {available.map(group)}
        {locked.length > 0 && (
          <section className="ga-next" ref={requested ? focus : undefined} aria-label="다음 동네">
            <h2>다음 동네</h2>
            <div>
              {locked.map(({ name, chapter, rows }) => (
                <Link
                  key={chapter}
                  to={paths.exploration}
                  state={{ code: rows[0].code }}
                  aria-label={name + " 잠금 해제 방법"}
                >
                  <img src={`/v8/empty-${chapter}.webp`} alt="" />
                  {name}
                </Link>
              ))}
            </div>
          </section>
        )}
        {group(bonus)}
      </div>
      <footer>
        {notice && <LockNotice target={notice} next={next} pendingChapter={pendingChapter} />}
        {finished ? (
          <Link className="v-btn" to={paths.ending}>
            엔딩 보기
          </Link>
        ) : pendingChapter ? (
          <Link className="v-btn" to={href.comic(String(pendingChapter))}>
            다음 이야기 보기
          </Link>
        ) : (
          <Link className="v-btn" to={href.tutorial(next)}>
            이어서 하기 · {gameTitle(current)}
          </Link>
        )}
      </footer>
    </div>
  );
}
