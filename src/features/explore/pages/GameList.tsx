import "../explore.scss";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { Header } from "../../../shared/ui/Header";
import { Star } from "../../../shared/ui/Star";
import { Stars } from "../../../shared/ui/Stars";
import { chapters, gameByCode, gameCopy, games, maxStars } from "../../games";
import { useGameStore } from "../../progress";
import { LockNotice } from "./LockNotice";

const districts = chapters.map((name, i) => ({
  name,
  chapter: i + 1,
  rows: games.filter((game) => game.chapter === i + 1),
}));

export function GameList() {
  const { state: request } = useLocation();
  const { next: discoveryOrigin } = useDiscoveryHistory();
  const { state, next, stars, stamps, canPlay, pendingChapter, completed } = useGameStore();
  const { t, title, local, lang, back } = gameCopy(state.language);
  const current = gameByCode(next)!;
  const finished = completed === games.length;
  const available = districts.filter(({ rows }) => canPlay(rows[0].code));
  const locked = districts.filter((district) => !available.includes(district));
  const requested = locked.find((d) => d.chapter === request?.chapter);
  const [notice, setNotice] = useState(requested?.rows[0]);
  const focus = useRef<HTMLElement>(null);
  const target = request?.chapter ?? current.chapter;

  useLayoutEffect(() => {
    focus.current?.scrollIntoView?.({ block: "nearest" });
  }, [target]);

  function group({ chapter, name: area, rows }: (typeof districts)[number]) {
    const name = local(area);
    const total = rows.reduce((n, g) => n + (state.best[g.code] ?? 0), 0);
    const won = stamps.includes(chapter);
    return (
      <section
        key={chapter}
        ref={chapter === target ? focus : undefined}
        className="ga-chapter"
        aria-label={name}
      >
        <h2>
          {won ? (
            <Link to={href.chapterClear(String(chapter))} aria-label={t("seeStamp", name)}>
              <img src={`/v8/stamp-${chapter}.webp`} alt="" />
            </Link>
          ) : <img src={`/v8/empty-${chapter}.webp`} alt="" />}
          {name}
          <span>
            <Star size={16} alt={t("star")} /> {total} / {rows.length * 3}
          </span>
        </h2>
        {rows.map((game) =>
          canPlay(game.code) ? (
            <Link
              key={game.code}
              to={href.tutorial(game.code)}
              state={{ discoveryOrigin }}
              aria-current={game.code === next && !finished ? "step" : undefined}
            >
              {title(game)}
              {state.best[game.code]
                ? <Stars count={state.best[game.code]} label={t("stars", state.best[game.code])} />
                : <span>{game.code === next ? t("now") : t("try")}</span>}
            </Link>
          ) : (
            <button key={game.code} aria-disabled="true" onClick={() => setNotice(game)}>
              {title(game)}
              <span>{t("locked")}</span>
            </button>
          ),
        )}
      </section>
    );
  }

  return (
    <div className="ga-list" lang={lang} data-node-id="3188:14674">
      <Header title={t("list")} back={paths.exploration} backLabel={back}
        right={<><Star size={22} detailed alt={t("star")} /> {stars} / {maxStars}</>} />
      <div className="ga-groups">
        {available.map(group)}
        {locked.length > 0 && (
          <section className="ga-next" ref={requested ? focus : undefined} aria-label={t("nextArea")}>
            <h2>{t("nextArea")}</h2>
            <div>
              {locked.map(({ name, chapter, rows }) => (
                <Link
                  key={chapter}
                  to={paths.exploration}
                  state={{ code: rows[0].code, discoveryOrigin }}
                  aria-label={t("howOpen", local(name))}
                >
                  <img src={`/v8/empty-${chapter}.webp`} alt="" />
                  {local(name)}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      <footer>
        {notice && <LockNotice target={notice} />}
        {finished ? (
          <Link className="v-btn" to={paths.ending}>
            {t("ending")}
          </Link>
        ) : pendingChapter ? (
          <Link className="v-btn" to={href.comic(String(pendingChapter))}>
            {t("story")}
          </Link>
        ) : (
          <Link className="v-btn" to={href.tutorial(next)} state={{ discoveryOrigin }}>
            {t("resume", title(current))}
          </Link>
        )}
      </footer>
    </div>
  );
}
