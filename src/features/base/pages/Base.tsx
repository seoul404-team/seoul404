import { LineIcon } from "../../../shared/ui/LineIcon";
import { useEffect } from "react";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Star } from "../../../shared/ui/Star";
import { chapters, starsPerItem } from "../../games";
import { useGameStore } from "../../progress";
import { useRecovery } from "../hooks/useRecovery";
import { roomSetup } from "../model/starterRoom";
import { starTiers } from "../model/decor";
import { BaseScene } from "../ui/Scene";
import styles from "./Base.module.scss";

const editorFonts: Record<string, string[]> = {
  ko: ['600 14px "Room Extra"'],
  ja: ['600 15px "Room JP"', '700 14px "Room JP"'],
};

export function Base() {
  const { state, stars, cleared, stamps } = useGameStore();
  const { copy, game, percent, hint, action, name, resume, finished, pendingChapter } = useRecovery();
  const { t, label } = copy;
  useEffect(() => {
    const fonts = document.fonts;
    const needed = editorFonts[copy.lang];
    if (!fonts?.load || !needed) return;
    // 기지 표시를 늦추지 않고 현재 언어의 꾸미기 글꼴만 준비한다.
    let active = true;
    void fonts.ready.then(() => {
      if (active) return Promise.allSettled(needed.map(font => fonts.load(font)));
    });
    return () => { active = false; };
  }, [copy.lang]);
  const { equipped, starter } = roomSetup(state, stars, cleared, stamps);
  // 다 깬 뒤에도 게임은 계속할 수 있다. 엔딩은 복구율 카드를 누르면 나오는 회로 화면에서 본다.
  const play = finished ? { to: paths.exploration } : resume;
  const chapter = pendingChapter ?? game.chapter;
  const chapterLabel = finished ? t("complete") : `Ch.${chapter} ${label(chapters[chapter - 1])}`;
  return (
    <div className={styles.viewport}>
    <div lang={copy.lang} className={styles.page} data-node-id="3710:23747">
      <BaseScene items={equipped} draft={starter} />
      <h1 className={styles.chapter}>{chapterLabel}</h1>
      <Link className={styles.edit} data-tour="customize" to={paths.customize}>
        <img src="/v8/confirmed/sofa.webp" alt="" /> {t("decorate")}
      </Link>
      <Link className={styles.stars} data-tour="stars" to={paths.customize} state={{ tab: 0 }}>
        <Star size={16} alt="★" /> {stars} · {stars >= starTiers * starsPerItem ? t("all") : t("next", starsPerItem - (stars % starsPerItem))}
      </Link>
      <Link className={styles.recovery} data-tour="recovery" to={paths.recovery}>
        <div className={styles.title}><span>{t("rate")}</span><strong>{percent}%</strong></div>
        <div className={styles.milestones} aria-label={`${t("chapters")} ${stamps.length} / ${chapters.length}`}>
          <span style={{ width: `${Math.min(100, Math.max(0, (stamps.length - 1) / (chapters.length - 1) * 100))}%` }} />
          {chapters.map((area, index) => <Star key={area} size={24} won={stamps.includes(index + 1)} alt={label(area) + " " + t(stamps.includes(index + 1) ? "done" : "todo")} />)}
        </div>
        <small>{hint}</small>
      </Link>
      <Link className={styles.play} data-tour="play" {...play}>
        <strong><LineIcon name="play" size={16} />{(!finished && action) || t("play")}</strong>
        <span>{name}<LineIcon name="chevron-right" size={16} /></span>
      </Link>
    </div>
    </div>
  );
}
