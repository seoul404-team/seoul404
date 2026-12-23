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
  const { game, percent, hint, action, name, resume, finished, pendingChapter } = useRecovery();
  const { equipped } = availableDecor(state.equipped, stars, cleared);
  const chapter = pendingChapter ?? game.chapter;
  const chapterLabel = finished ? "서울 탐사 완료" : chapter ? `Ch.${chapter} ${chapters[chapter - 1]}` : "보너스";
  return (
    <div className={styles.page} data-node-id="3710:23747">
      <Scene items={equipped} />
      <h1 className={styles.chapter}>{chapterLabel}</h1>
      <Link className={styles.edit} data-tour="customize" to={paths.customize}>
        <img src="/v8/confirmed/sofa.webp" alt="" /> 꾸미기
      </Link>
      <div className={styles.bubble}>뭐하냥?<img src="/v8/confirmed/bubble-tail.webp" alt="" /></div>
      <Link className={styles.stars} data-tour="stars" to={paths.customize} state={{ tab: 0 }}>
        ★ {stars} · {stars >= 15 ? "착용 아이템 모두 획득" : "다음 아이템까지 " + (5 - (stars % 5)) + "개"}
      </Link>
      <Link className={styles.recovery} data-tour="recovery" to={paths.recovery}>
        <div className={styles.title}><span>서울 데이터 복구율</span><strong>{percent}%</strong></div>
        <div className={styles.milestones} aria-label={`챕터 완료 ${stamps.length} / ${chapters.length}`}>
          <span style={{ width: `${Math.min(100, Math.max(0, (stamps.length - 1) / (chapters.length - 1) * 100))}%` }} />
          {chapters.map((label, index) => <img key={label} alt={label + (stamps.includes(index + 1) ? " 완료" : " 미완료")} src={`/v8/confirmed/star-${stamps.includes(index + 1) ? "small" : "empty-small"}.webp`} />)}
        </div>
        <small>{hint}</small>
      </Link>
      <Link className={styles.play} data-tour="play" {...resume}>
        <strong>▸ {action ?? "게임하기"}</strong>
        <span>{name + " ›"}</span>
      </Link>
    </div>
  );
}
