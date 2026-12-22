import { useState } from "react";
import { Link, useLocation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { chapters, games, gameTitle, maxStars } from "../../games";
import { useGameStore } from "../../progress";
import { LockNotice } from "./LockNotice";

export function GameList() {
  const { state: request } = useLocation();
  const { state, next, stars, stamps, canPlay, pendingChapter, completed } = useGameStore();
  const current = games.find((g) => g.code === next)!;
  const finished = completed === games.length;
  const requested = games.find((g) => g.chapter === request?.chapter);
  const [notice, setNotice] = useState(() => requested && !canPlay(requested.code) ? requested : undefined);
  const [expanded, setExpanded] = useState<number[]>(() => [
    0,
    ...stamps,
    ...(pendingChapter ? [] : [current.chapter]),
  ]);
  return (
    <div className="ga-list" data-node-id="3188:14674">
      <header>
        <Link to={paths.exploration}>
          <span>‹</span> 게임 목록
        </Link>
        <span>
          <img src="/v8/confirmed/star-small.webp" width="16" alt="별" /> {stars} / {maxStars}
        </span>
      </header>
      {[...chapters.map((_, i) => i + 1), 0].map((c) => {
        const rows = games.filter((g) => g.chapter === c);
        const total = rows.reduce((n, g) => n + (state.best[g.code] ?? 0), 0);
        const blocked = !canPlay(rows[0].code);
        const shown = !blocked && expanded.includes(c);
        return (
          <section key={c} data-locked={blocked}>
            <button
              aria-expanded={shown}
              aria-disabled={blocked}
              onClick={() => {
                setNotice(blocked ? rows[0] : undefined);
                if (!blocked) setExpanded(shown ? expanded.filter((n) => n !== c) : [...expanded, c]);
              }}
            >
              <div className="ga-list-chapter">
                {!!c && <img src={`/v8/${blocked ? "empty" : "stamp"}-${c}.webp`} alt="" />}
                {c ? c + " " + chapters[c - 1] : "보너스 게임"}
              </div>
              <span>
                {blocked ? "잠김" : <> <img src="/v8/confirmed/star-small.webp" width="14" alt="별" /> {total} / {rows.length * 3}</>}
              </span>
            </button>
            {shown &&
              rows.map((g) =>
                !canPlay(g.code) ? (
                  <button
                    key={g.code}
                    className="ga-locked-row"
                    aria-disabled="true"
                    onClick={() => setNotice(g)}
                  >
                    {gameTitle(g)}
                    <span>잠김</span>
                  </button>
                ) : (
                  <Link
                    key={g.code}
                    to={href.tutorial(g.code)}
                    className={!state.best[g.code] ? "active" : ""}
                  >
                    {gameTitle(g)}
                    <span>
                      {state.best[g.code]
                        ? <span className="ga-list-rating" aria-label={`별 ${state.best[g.code]}개`}>{[1,2,3].map(n => <img key={n} src={`/v8/confirmed/${n <= state.best[g.code] ? "star-small" : "star-empty-small"}.webp`} alt="" />)}</span>
                        : c
                          ? "지금 할 차례  ›"
                          : "해 보기  ›"}
                    </span>
                  </Link>
                ),
              )}
            {shown && stamps.includes(c) && (
              <Link to={href.chapterClear(String(c))}>
                스탬프 보기<span>이야기 ›</span>
              </Link>
            )}
          </section>
        );
      })}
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
