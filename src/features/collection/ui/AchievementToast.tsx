import { useEffect, useEffectEvent, useRef, useState } from "react";
import { playSound, wakeSound } from "../../../shared/audio/sound";
import { useGameStore } from "../../progress";
import { bookCopy } from "../data/copy";
import { takeAwards } from "../model/notifications";
import { AchievementSheet, Badge } from "./Achievements";
import styles from "./Achievements.module.scss";

export function AchievementToast({ runId }: { runId: string }) {
  const { state } = useGameStore();
  const { t } = bookCopy(state.language);
  const batch = useRef<ReturnType<typeof takeAwards>>(undefined);
  const [awards, setAwards] = useState<ReturnType<typeof takeAwards>>();
  const [detail, setDetail] = useState(false);
  const chime = useEffectEvent(() => {
    if (!state.sound) return;
    const audio = wakeSound();
    if (audio?.state === "running") {
      playSound(audio, audio.destination, { at: 0, from: 720, to: 1440, length: 0.14, volume: 0.04 }, audio.currentTime);
    }
  });

  useEffect(() => {
    batch.current ??= takeAwards(runId);
    const fresh = batch.current;
    if (!fresh) return;
    let timer = window.setTimeout(show, 1000);
    function show() {
      // 아이템 해금 창을 보고 있는 동안 토스트가 사라지지 않게 한다.
      if (document.querySelector("dialog[open]")) {
        timer = window.setTimeout(show, 250);
        return;
      }
      setAwards(fresh);
      chime();
    }
    return () => window.clearTimeout(timer);
  }, [runId]);

  useEffect(() => {
    if (!awards || detail) return;
    const timer = window.setTimeout(() => setAwards(undefined), 3000);
    return () => window.clearTimeout(timer);
  }, [awards, detail]);

  const award = awards?.[0];
  if (award && detail) return <AchievementSheet award={award} close={() => setAwards(undefined)} />;
  return (
    <div role="status" aria-live="polite">
      {awards && award && (
        <button type="button" className={styles.toast} aria-haspopup="dialog" onClick={() => setDetail(true)}>
          <Badge award={award} />
          <span>
            <strong>{t("unlockedAward")}</strong>
            <b>{award.title}</b>
          </span>
          {awards.length > 1 && <small>{t("moreAwards", String(awards.length - 1))}</small>}
        </button>
      )}
    </div>
  );
}
