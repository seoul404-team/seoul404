import { useEffect, useRef } from "react";
import { NewBadge } from "../../../shared/ui/NewBadge";
import { markAwardRead } from "../model/notifications";
import { useLanguage } from "../../progress";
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

function AwardItem({ award, fresh }: { award: Achievement; fresh: boolean }) {
  const { t } = bookCopy(useLanguage());
  const item = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!fresh || !item.current) return;
    let timer: number | undefined;
    let visible = typeof IntersectionObserver === "undefined";
    function update() {
      window.clearTimeout(timer);
      if (visible && !document.hidden) timer = window.setTimeout(() => markAwardRead(award.id), 2000);
    }
    const observer = visible ? undefined : new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.5;
      update();
    }, { threshold: 0.5 });
    observer?.observe(item.current);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [award.id, fresh]);

  return (
    <li ref={item} data-earned={award.earned}
      aria-label={award.title + " " + t(award.earned ? "achieved" : "pending") + (fresh ? " NEW" : "")}>
      <Badge award={award} />
      {fresh && <NewBadge className={styles.fresh} />}
      <b>{award.title}</b>
      <small>{award.detail}</small>
      {award.progress && <small>{award.progress}</small>}
    </li>
  );
}

export function Achievements({ items, label, unread }: { label: string; items: Achievement[]; unread: ReadonlySet<string> }) {
  return (
    <ul className={styles.grid} data-tour="achievements" aria-label={label}>
      {items.map(award => <AwardItem key={award.id} award={award} fresh={unread.has(award.id)} />)}
    </ul>
  );
}
