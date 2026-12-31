import { NewBadge } from "../../../shared/ui/NewBadge";
import { markAwardRead } from "../model/notifications";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { MoodPopo } from "../../../shared/ui/MoodPopo";
import { games, gameByCode } from "../../games";
import { useGameStore, useLanguage } from "../../progress";
import { lines } from "../data/achievementLines";
import { bookCopy } from "../data/copy";
import type { Achievement } from "../model/achievements";
import { Art } from "./Art";
import styles from "./Achievements.module.scss";

export function Badge({ award }: { award: Achievement }) {
  const { earned, art, lockedArt, item } = award;
  if (award.id === "chef" && item) {
    return (
      <span className={styles.art}>
        <span className={styles.ramenStack} aria-hidden="true">
          {[0, 1, 2].map(layer => <Art key={layer} name={item} locked={!earned} />)}
        </span>
      </span>
    );
  }
  const graphic = earned ? art : lockedArt ?? art;
  return (
    <span className={styles.art}>
      {award.id === "seoul" && earned && (
        <svg className={styles.confetti} viewBox="0 0 40 40" aria-hidden="true" shapeRendering="crispEdges">
          <path fill="#ff609c" d="M6 9h2v2h2v2H8v-2H6zM27 32h3v2h-3zM35 17h2v2h-2z" />
          <path fill="#469dff" d="M13 4h2v4h-2zM32 26h2v2h2v2h-2v-2h-2zM5 22h3v2H5z" />
          <path fill="#39c895" d="M30 8h2v2h-2v2h-2v-2h2zM9 29h2v3H9zM22 4h2v2h-2z" />
          <path fill="#9964ed" d="M4 15h2v3H4zM34 11h2v2h-2zM15 33h2v2h-2z" />
          <path fill="#ff933b" d="M10 18h1v2h-1zM25 9h2v2h-2zM21 30h2v3h-2zM34 21h2v2h-2z" />
        </svg>
      )}
      {graphic ? <img className={!earned && !lockedArt ? styles.silhouette : undefined} src={`/v8/confirmed/${graphic}.webp`} alt="" />
        : item && <Art name={item} locked={!earned} />}
    </span>
  );
}

export function AchievementSheet({ award, close }: { award: Achievement; close: () => void }) {
  const { state, canPlay, openAll } = useGameStore();
  const { t, local, index } = bookCopy(state.language);
  const { title, earned, id, value, target, code } = award;
  useEffect(() => {
    if (earned && !openAll) markAwardRead(id);
  }, [earned, openAll, id]);
  const line = lines[id][earned ? "earned" : "pending"];
  const game = code && gameByCode(code);
  const playable = game && canPlay(game.code);
  const attempts = id === "week" || id === "lives";
  const related = games.filter(g => {
    if (id === "walk") return g.code === "2-2" || g.code === "2-3";
    if (award.chapter !== undefined) return g.chapter === award.chapter;
    if (id === "constellation") return state.best[g.code] === 3;
    if (id === "citizen") return state.best[g.code] >= 2;
    return attempts ? state.plays[g.code] > 0 : state.best[g.code] > 0;
  });
  return (
    <Dialog label={title} close={close} closeLabel={t("close")}>
      <div className={styles.sheet} data-earned={earned}>
        <Badge award={award} />
        <span className={styles.status}>{t(earned ? "achieved" : "pending")}</span>
        <h2>{title}</h2>
        <div className={styles.quote}>
          <MoodPopo mood={line.mood} color={state.color} />
          <span>{line.text[index]}</span>
        </div>
        <div className={styles.goal}>
          <span>{award.goal}</span>
          <strong>{value} / {target}</strong>
        </div>
        <progress aria-label={award.goal} value={value} max={target} />
        {game ? (
          <div className={styles.game}>
            <span>{t("related")}</span>
            <b>{game.code} {local(game.name)}</b>
          </div>
        ) : related.length > 0 && !(attempts && openAll) && (
          <details className={styles.related} open={id === "walk" || award.chapter !== undefined}>
            <summary>{t("related")} ({related.length})</summary>
            {related.map(g => (
              <div className={styles.game} key={g.code}>
                <span>{g.code} {local(g.name)}</span>
                <b>{attempts ? state.plays[g.code] : t("stars", String(state.best[g.code] ?? 0))}</b>
              </div>
            ))}
          </details>
        )}
        <Link className="v-btn" to={playable ? href.tutorial(game.code) : paths.exploration}
          state={game && !playable ? { code: game.code } : undefined}>
          {t(!game ? "toMap" : !playable ? "how" : earned ? "replay" : "tryGame")}
        </Link>
      </div>
    </Dialog>
  );
}

export function Achievements({ items, label, unread }: { label: string; items: Achievement[]; unread: ReadonlySet<string> }) {
  const { t } = bookCopy(useLanguage());
  const [selected, setSelected] = useState<Achievement["id"]>();
  const active = items.find(item => item.id === selected);
  return (
    <>
      <ul className={styles.grid} data-tour="achievements" aria-label={label}>
        {items.map(award => (
          <li key={award.id} data-earned={award.earned}>
            <button type="button" aria-haspopup="dialog" onClick={() => setSelected(award.id)}
              aria-label={award.title + " " + t(award.earned ? "achieved" : "pending") + (unread.has(award.id) ? " NEW" : "")}>
              <Badge award={award} />
              {unread.has(award.id) && <NewBadge className={styles.fresh} />}
              <b>{award.title}</b>
              <small>{award.detail}</small>
              {award.progress && <small>{award.progress}</small>}
            </button>
          </li>
        ))}
      </ul>
      {active && <AchievementSheet award={active} close={() => setSelected(undefined)} />}
    </>
  );
}
