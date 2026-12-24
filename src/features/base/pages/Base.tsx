import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Star } from "../../../shared/ui/Star";
import { chapters, starsPerItem } from "../../games";
import { useGameStore } from "../../progress";
import { useRecovery } from "../hooks/useRecovery";
import { availableDecor, decor } from "../model/decor";
import { Scene } from "../ui/Scene";
import styles from "./Base.module.scss";

export function Base() {
  const { state, stars, cleared, stamps } = useGameStore();
  const { copy, game, percent, hint, action, name, resume, finished, pendingChapter } = useRecovery();
  const { t, label } = copy;
  const { equipped } = availableDecor(state.equipped, stars, cleared);
  const chapter = pendingChapter ?? game.chapter;
  const chapterLabel = finished ? t("complete") : `Ch.${chapter} ${label(chapters[chapter - 1])}`;
  return (
    <div lang={copy.lang} className={styles.page} data-node-id="3710:23747">
      <Scene items={equipped} />
      <h1 className={styles.chapter}>{chapterLabel}</h1>
      <Link className={styles.edit} data-tour="customize" to={paths.customize}>
        <img src="/v8/confirmed/sofa.webp" alt="" /> {t("decorate")}
      </Link>
      <div className={styles.bubble}>{t("chat")}<img src="/v8/confirmed/bubble-tail.webp" alt="" /></div>
      <Link className={styles.stars} data-tour="stars" to={paths.customize} state={{ tab: 0 }}>
        ★ {stars} · {stars >= (decor[0].length - 1) * starsPerItem ? t("all") : t("next", starsPerItem - (stars % starsPerItem))}
      </Link>
      <Link className={styles.recovery} data-tour="recovery" to={paths.recovery}>
        <div className={styles.title}><span>{t("rate")}</span><strong>{percent}%</strong></div>
        <div className={styles.milestones} aria-label={`${t("chapters")} ${stamps.length} / ${chapters.length}`}>
          <span style={{ width: `${Math.min(100, Math.max(0, (stamps.length - 1) / (chapters.length - 1) * 100))}%` }} />
          {chapters.map((area, index) => <Star key={area} size={22} won={stamps.includes(index + 1)} alt={label(area) + " " + t(stamps.includes(index + 1) ? "done" : "todo")} />)}
        </div>
        <small>{hint}</small>
      </Link>
      <Link className={styles.play} data-tour="play" {...resume}>
        <strong>▸ {action ?? t("play")}</strong>
        <span>{name + " ›"}</span>
      </Link>
    </div>
  );
}
