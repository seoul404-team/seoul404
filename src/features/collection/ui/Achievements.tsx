import { useEffect, useRef } from "react";
import { NewBadge } from "../../../shared/ui/NewBadge";
import { markAwardRead } from "../model/notifications";
import { useLanguage } from "../../progress";
import { bookCopy } from "../data/copy";
import type { Achievement } from "../model/achievements";
import styles from "./Achievements.module.scss";

export function Badge({ award }: { award: Achievement }) {
  const { id, earned } = award;
  return (
    <span className={styles.art}>
      <img className={id === "seoul" ? styles.confetti : undefined} src={`/v8/awards/${id}${earned ? "" : "-locked"}.webp`} alt="" />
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
    <li ref={item} id={"award-" + award.id} tabIndex={-1} data-earned={award.earned}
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
