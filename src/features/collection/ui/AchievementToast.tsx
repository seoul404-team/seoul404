import { type PointerEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import { Link } from "react-router";
import { playSound, wakeSound } from "../../../shared/audio/sound";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";
import { bookCopy } from "../data/copy";
import { takeAwards } from "../model/notifications";
import { Badge } from "./Achievements";
import styles from "./Achievements.module.scss";

export function AchievementToast({ runId, onOpen }: { runId: string; onOpen?: () => void }) {
  const { state } = useGameStore();
  const { t } = bookCopy(state.language);
  const batch = useRef<ReturnType<typeof takeAwards>>(undefined);
  const [awards, setAwards] = useState<ReturnType<typeof takeAwards>>();
  const [phase, setPhase] = useState<"shown" | "held" | "leaving">("shown");
  const drag = useRef<{ id: number; y: number; scale: number }>(undefined);
  const moved = useRef(false);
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
    // 손을 대거나 키보드로 고른 동안에는 사라지지 않는다. 올라가는 0.2초까지 더해 모두 4초다.
    if (!awards || phase === "held") return;
    const timer = phase === "leaving"
      ? window.setTimeout(() => setAwards(undefined), 200)
      : window.setTimeout(() => setPhase("leaving"), 3800);
    return () => window.clearTimeout(timer);
  }, [awards, phase]);

  const change = (next: typeof phase) => setPhase(now => now === "leaving" ? now : next);
  function distance(event: PointerEvent) {
    const from = drag.current;
    return from?.id === event.pointerId ? Math.min(0, (event.clientY - from.y) / from.scale) : undefined;
  }
  function release(event: PointerEvent<HTMLElement>, dismiss: boolean) {
    if (distance(event) === undefined) return;
    drag.current = undefined;
    if (!dismiss) event.currentTarget.style.removeProperty("--toast-drag");
    change(dismiss ? "leaving" : "shown");
  }

  const award = awards?.[0];
  return (
    <div role="status" aria-live="polite">
      {awards && award && (
        <Link
          className={styles.toast}
          data-leaving={phase === "leaving" || undefined}
          to={paths.collection}
          state={{ award: award.id }}
          draggable={false}
          onFocus={() => change("held")}
          onBlur={() => change("shown")}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            const box = event.currentTarget;
            moved.current = false;
            drag.current = { id: event.pointerId, y: event.clientY, scale: box.getBoundingClientRect().width / box.offsetWidth || 1 };
            box.setPointerCapture?.(event.pointerId);
            change("held");
          }}
          onPointerMove={event => {
            const dy = distance(event);
            if (dy === undefined) return;
            if (dy < -8) moved.current = true;
            if (moved.current) event.currentTarget.style.setProperty("--toast-drag", dy + "px");
          }}
          onPointerUp={event => release(event, (distance(event) ?? 0) <= -24)}
          onPointerCancel={event => release(event, false)}
          onClick={event => {
            // 밀고 난 뒤 손을 뗀 것은 누른 것으로 보지 않는다. 키보드(detail 0)는 그대로 연다.
            if (moved.current && event.detail !== 0) event.preventDefault();
            else onOpen?.();
          }}
        >
          <Badge award={award} />
          <span>
            <strong>{t("unlockedAward")}</strong>
            <b>{award.title}</b>
          </span>
          {awards.length > 1 && <small>{t("moreAwards", String(awards.length - 1))}</small>}
        </Link>
      )}
    </div>
  );
}
