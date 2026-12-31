import { guideCopy } from "../data/guideCopy";
import { Link, useLocation, useParams } from "react-router";
import { useEffect, useRef } from "react";
import { href, paths } from "../../../shared/navigation/paths";
import { guideActions, relatedGuides } from "../data/guideLinks";
import { useBack } from "../../../shared/navigation/useBack";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { closeOnEscape } from "../../../shared/ui/Dialog";
import { Missing } from "../../../shared/ui/Missing";
import { useGameStore } from "../../progress";
import { EmergencyButton } from "../../my";
import { guides } from "../data/guides";
import { rememberGuide } from "../data/recentGuides";
import { guideScenes } from "../data/guideScenes";
import { useSceneInView } from "../hooks/useSceneInView";
import { GuideScene } from "../ui/GuideScene";
import { GuideList } from "./GuideList";
import styles from "./Guide.module.scss";

// Match the Korean wording on signs even when the device is set to another language.
const signLabels: Record<string, Record<number, string>> = {
  bus: { 1: "가로변 · 중앙", 2: "정류소 번호 22-137 · 버스 405", 3: "1분 · 곧 도착" },
  topup: { 2: "교통카드 충전" }, metro: { 2: "1회용 교통카드", 5: "보증금 환급" },
  restroom: { 1: "화장실" }, pharmacy: { 1: "약국" }, lost: { 2: "경찰민원24 · 습득물" },
  change: { 2: "갈아타는 곳" }, arex: { 2: "일반열차", 3: "직통열차" },
  airport: { 2: "공항버스 매표소" }, "last-train": { 2: "막차" },
  locker: { 3: "보관", 4: "찾기" }, waiting: { 2: "대기 등록" },
  self: { 1: "셀프" }, kiosk: { 2: "매장 · 포장" }, table: { 3: "호출" },
  bill: { 1: "선결제 · 후불" }, trash: { 2: "음식물 · 재활용 · 일반" },
  duty: { 3: "면세품 인도장" }, "airport-tax": { 3: "세금 환급" },
};

export function Guide() {
  const { guideId } = useParams();
  const { state } = useLocation();
  const data = guides.find((g) => g.id === guideId);
  const back = useBack(paths.guides);
  const { state: progress } = useGameStore();
  const { tr, lang, back: backLabel } = guideCopy(progress.language);
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => { dialog.current?.focus({ preventScroll: true }); }, [guideId]);
  useEffect(() => { if (data) rememberGuide(data.id); }, [data]);
  const steps = useRef<HTMLDivElement>(null);
  const inView = useSceneInView(steps, data?.id);
  if (!data) return <Missing />;
  const action = guideActions[data.id];
  const moveIn = !!state?.guideList && (data.id === "metro" || data.id === "kiosk");
  return (
    <div lang={lang} className={styles.stage}>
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
        onKeyDown={closeOnEscape(back)}
      >
        <header>
          <div><h1 id="guide-title">{tr(data.title)}</h1><p>{tr(data.type)}</p></div>
          <button type="button" aria-label={backLabel} onClick={back}><LineIcon name="close" /></button>
        </header>
        <div key={data.id} ref={steps} className={styles.steps} data-restore-scroll="guide-steps">
          {data.steps.map(([title, caption], i) => (
            <section className={styles.step} key={caption}>
              {guideScenes[data.id] ? <GuideScene id={data.id} step={i + 1} moving={i === inView} /> : data.images.includes(i + 1) && <img src={`/v8/confirmed/guide-${data.id}-${i + 1}.webp`} width="342" height="208" loading={i > 1 ? "lazy" : "eager"} alt="" />}
              <div>
                <b>{i + 1}</b>
                <div>
                  {lang !== "ko" && signLabels[data.id]?.[i + 1] && (
                    <span className={styles.sign} lang="ko">{signLabels[data.id][i + 1]}</span>
                  )}
                  {title && <h2>{tr(title)}</h2>}
                  <p className={title ? undefined : styles.instruction}>{tr(caption)}</p>
                </div>
              </div>
            </section>
          ))}
          <aside>
            <img src="/v8/confirmed/guide-professor.webp" width="48" height="48" alt="" loading="lazy" />
            <div><strong>{tr("포포의 팁")}</strong>{tr(data.tip)}</div>
          </aside>
          {lang !== "ko" && data.phrase && (
            <details>
              <summary>{tr("한국어로 보여주기")}</summary>
              <p>{tr(data.phrase)}</p>
              <p lang="ko">{data.phrase}</p>
            </details>
          )}
          <nav className={styles.related} aria-labelledby="related-title">
            <h2 id="related-title">{tr("함께 보면 좋은 가이드")}</h2>
            {relatedGuides(data.id).map(item => (
              <Link key={item.id} to={href.guide(item.id)} state={state}>
                {tr(item.title)}
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                  <path d="m7 4 5 5-5 5" />
                </svg>
              </Link>
            ))}
          </nav>
        </div>
        {(action || data.type === "긴급") && (
          <div className={styles.actions} key={"actions-" + data.id}>
            {action && (
              <a className="v-btn" href={action.url} target="_blank" rel="noopener noreferrer"
                aria-label={tr(action.label) + " · " + tr("새 탭에서 열기")}>
                {tr(action.label)}
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M5 15 15 5M5 5h10v10" />
                </svg>
              </a>
            )}
            {data.type === "긴급" && <EmergencyButton label={tr("긴급 연락처")} />}
          </div>
        )}
      </div>
    </div>
  );
}
