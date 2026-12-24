import { useGameStore } from "../../progress";
import { bookCopy } from "../data/copy";
import { achievements } from "../model/achievements";
import { Art } from "./Art";
import styles from "./Achievements.module.scss";

export function Achievements({ items }: { items: ReturnType<typeof achievements> }) {
  const { t } = bookCopy(useGameStore().state.language);
  return (
    <ul className={styles.grid} data-tour="achievements" aria-label={t("awards")}>
      {items.map(({ title, earned, detail, art, lockedArt, item }) => {
        const graphic = earned ? art : lockedArt ?? art;
        return (
          <li key={title} data-earned={earned} aria-label={title + " " + t(earned ? "achieved" : "pending")}>
            <div className={styles.art}>
              {graphic ? <img className={!earned && !lockedArt ? styles.silhouette : undefined} src={`/v8/confirmed/${graphic}.webp`} alt="" />
                : item && <Art name={item} locked={!earned} />}
            </div>
            <b>{title}</b>
            <small>{detail}</small>
          </li>
        );
      })}
    </ul>
  );
}
