import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { chapters } from "../../games";
import { useGameStore } from "../../progress";
import { useRecovery } from "../hooks/useRecovery";
import { availableDecor } from "../model/decor";
import { Scene } from "../ui/Scene";
import styles from "./Base.module.scss";

export function Base() {
  const { state, stars, cleared, stamps } = useGameStore();
  const { copy, game, percent, hint, action, name, resume, finished, pendingChapter } = useRecovery();
  const { t, label } = copy;
  const { equipped } = availableDecor(state.equipped, stars, cleared);
  const chapter = pendingChapter ?? game.chapter;
  const chapterLabel = finished ? t("complete") : chapter ? `Ch.${chapter} ${label(chapters[chapter - 1])}` : t("bonus");
  return (
    <div lang={copy.lang} className={styles.page} data-node-id="3710:23747">
      <Scene items={equipped} />
      <h1 className={styles.chapter}>{chapterLabel}</h1>
      <Link className={styles.edit} data-tour="customize" to={paths.customize}>
        <img src="/v8/confirmed/sofa.webp" alt="" /> {t("decorate")}
      </Link>
      <div className={styles.bubble}>{t("chat")}<img src="/v8/confirmed/bubble-tail.webp" alt="" /></div>
      <Link className={styles.stars} data-tour="stars" to={paths.customize} state={{ tab: 0 }}>
        ★ {stars} · {stars >= 15 ? t("all") : t("next", 5 - (stars % 5))}
      </Link>
      <Link className={styles.recovery} data-tour="recovery" to={paths.recovery}>
        <div className={styles.title}><span>{t("rate")}</span><strong>{percent}%</strong></div>
        <div className={styles.milestones} aria-label={`${t("chapters")} ${stamps.length} / ${chapters.length}`}>
          <span style={{ width: `${Math.min(100, Math.max(0, (stamps.length - 1) / (chapters.length - 1) * 100))}%` }} />
          {chapters.map((area, index) => <img key={area} alt={label(area) + " " + t(stamps.includes(index + 1) ? "done" : "todo")} src={`/v8/confirmed/star-${stamps.includes(index + 1) ? "small" : "empty-small"}.webp`} />)}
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
