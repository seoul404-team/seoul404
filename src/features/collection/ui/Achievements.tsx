import { achievements } from "../model/achievements";
import { Art } from "./Art";
import styles from "./Achievements.module.scss";

export function Achievements({ items }: { items: ReturnType<typeof achievements> }) {
  return (
    <ul className={styles.grid} data-node-id="3673:23342" aria-label="업적">
      {items.map(({ title, earned, detail, art, lockedArt, item }) => {
        const graphic = earned ? art : lockedArt ?? art;
        return (
          <li key={title} data-earned={earned} aria-label={title + (earned ? " 달성" : " 미달성")}>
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
