import { Link, useLocation, useParams } from "react-router";
import { useEffect, useRef } from "react";
import { href, paths } from "../../../shared/navigation/paths";
import { useBack } from "../../../shared/navigation/useBack";
import { Missing } from "../../../shared/ui/Missing";
import { games, gameTitle } from "../../games";
import { useGameStore } from "../../progress";
import { guides } from "../data/guides";
import { GuideList } from "./GuideList";
import styles from "./Guide.module.scss";

export function Guide() {
  const { guideId } = useParams();
  const { state } = useLocation();
  const data = guides.find((g) => g.id === guideId);
  const back = useBack(paths.guides);
  const { canPlay } = useGameStore();
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => { dialog.current?.focus({ preventScroll: true }); }, [guideId]);
  if (!data) return <Missing />;
  const practice = games.find((g) => g.code === data.practice);
  const moveIn = !!state?.guideList && (data.id === "metro" || data.id === "kiosk");
  return (
    <div className={styles.stage}>
      <div inert className={styles.underlay}><GuideList background /></div>
      <div className={styles.shade} onClick={back} />
      <div
        className={styles.modal}
        data-move-in={moveIn || undefined}
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
        onKeyDown={(event) => { if (event.key === "Escape") back(); }}
      >
        <header>
          <div><h1 id="guide-title">{data.title}</h1><p>{data.type} · {data.steps.length}스텝</p></div>
          <button type="button" aria-label="뒤로" onClick={back}>×</button>
        </header>
        <div className={styles.steps}>
          {data.steps.map(([title, caption], i) => (
            <section className={styles.step} key={title}>
              {data.illustrated && <img src={`/v8/confirmed/guide-${data.id}-${i + 1}.webp`} width="342" height="208" loading={i > 1 ? "lazy" : "eager"} alt="" />}
              <div><b>{i + 1}</b><div><h2>{title}</h2><p>{caption}</p></div></div>
            </section>
          ))}
          <aside>{data.tip}</aside>
        </div>
        {practice && (
          <Link className={styles.practice}
            to={canPlay(practice.code) ? href.tutorial(practice.code) : paths.exploration}
            state={canPlay(practice.code) ? undefined : { code: practice.code }}>
            <img src={`/v8/confirmed/guide-${data.id === "metro" ? "subway" : data.id}-2.webp`} alt="" />
            <span><small>게임으로 연습해 봐요</small><strong>{gameTitle(practice)}</strong></span>
            <b aria-hidden="true" />
          </Link>
        )}
        {data.id === "emergency" && <Link className="v-btn" to={paths.emergency}>긴급 연락처</Link>}
      </div>
    </div>
  );
}
