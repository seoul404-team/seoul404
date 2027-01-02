import { useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Star } from "../../../shared/ui/Star";
import { chapters, gameByCode, starsPerItem } from "../../games";
import { useGameStore } from "../../progress";
import { useRecovery } from "../hooks/useRecovery";
import { roomSetup } from "../model/starterRoom";
import { starTiers } from "../model/decor";
import { BaseScene } from "../ui/Scene";
import styles from "./Base.module.scss";

export function Base() {
  const { state, stars, cleared, stamps, openAll, unlocked } = useGameStore();
  const { copy, percent, hint, action, name, resume, finished } = useRecovery();
  const { t, label } = copy;
  const { state: from } = useLocation();
  const actions = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const { equipped, room } = roomSetup(state, stars, cleared, stamps, openAll, unlocked);
  useLayoutEffect(() => {
    const node = actions.current!;
    const pane = scroll.current!;
    const scene = pane.querySelector(".rm-scene");
    // 짧은 화면에서도 첫 탭부터 포포에게 닿도록 방만 스크롤한다.
    // 저장 좌표와 하단 링크는 그대로 두고, 사용자가 스크롤할 때는 개입하지 않는다.
    const measure = () => {
      node.parentElement?.style.setProperty("--dock-height", node.offsetHeight + "px");
      const pet = scene?.querySelector(".rm-pet")?.getBoundingClientRect();
      if (!pet || !pane.clientHeight) return;
      const scale = pane.getBoundingClientRect().height / pane.clientHeight || 1;
      const overlap = (pet.bottom - node.getBoundingClientRect().top) / scale + 12;
      pane.scrollTop = Math.max(0, Math.ceil(pane.scrollTop + overlap));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observer.observe(pane);
    if (scene) observer.observe(scene);
    return () => observer.disconnect();
  }, [room.props.포포?.y]);
  // 다 깬 뒤에도 게임은 계속할 수 있다. 엔딩은 복구율 카드를 누르면 나오는 회로 화면에서 본다.
  // 카드 화면에서 기념품을 확인하러 왔으면 보던 카드 화면으로 돌아간다.
  const run = state.runs.find((r) => r.id === from?.run && r.stars > 0 && (r.first || openAll));
  const game = gameByCode(run?.code);
  const play = run && game
    ? { to: href.cards(run.id), state: { resumed: true }, label: t("resume"), name: game.code + " " + label(game.name) }
    : { ...(finished ? { to: paths.exploration } : resume), label: (!finished && action) || t("play"), name };
  const progress = Math.max(0, stamps.length - 1) / (chapters.length - 1);
  return (
    <div className={styles.viewport}>
      <div lang={copy.lang} className={styles.page} data-node-id="3710:23747">
        <div className={styles.roomScroll} ref={scroll} data-room-scroll="">
          <div className={styles.roomTrack}>
            <BaseScene items={equipped} draft={room} />
          </div>
        </div>
        <Link className={styles.edit} data-tour="customize" to={paths.customize}>
          <img src="/v8/confirmed/sofa.webp" alt="" /> {t("decorate")}
        </Link>
        <Link className={styles.stars} data-tour="stars" to={paths.customize} state={{ tab: 0 }}>
          <Star size={16} alt="★" /> {stars} · {unlocked || stars >= starTiers * starsPerItem ? t("all") : t("next", starsPerItem - (stars % starsPerItem))}
        </Link>
        <div className={styles.actions} ref={actions}>
          <Link className={styles.recovery} data-tour="recovery" to={paths.recovery}>
            <div className={styles.title}><span>{t("rate")}</span><strong>{percent}%</strong></div>
            <div className={styles.milestones} role="img" aria-label={`${t("chapters")} ${stamps.length} / ${chapters.length}`}>
              <span style={{ transform: `scaleX(${progress})` }} />
              {/* 어느 동네인지가 아니라 끝낸 동네 수다. 순서와 상관없이 왼쪽부터 켠다. */}
              {chapters.map((area, index) => <Star key={area} size={24} won={index < stamps.length} />)}
            </div>
            <small>{hint}</small>
          </Link>
          <Link className={styles.play} data-tour="play" to={play.to} state={"state" in play ? play.state : undefined}>
            <strong>
              <LineIcon name="play" size={16} />
              {play.label}
            </strong>
            <span>
              {play.name}
              <LineIcon name="chevron-right" size={16} />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
