import { useState, type CSSProperties } from "react";
import { playSound, wakeSound, type Sound } from "../../../shared/audio/sound";
import { useModal } from "../../../shared/ui/Dialog";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { dots, makeRecap, marks, Passport, useDotMotion } from "../../ending";
import { games } from "../../games";
import { useGameStore } from "../../progress";
import { myCopy } from "../data/copy";

// 도장이 쿵 찍히는 소리
const thud: Sound[] = [
  { at: 0, from: 0, length: 0.12, volume: 0.09, wave: "noise" },
  { at: 0, from: 160, to: 45, length: 0.24, volume: 0.26, wave: "triangle" },
];

// 스탬프 테두리와 같은 색으로 뒷면 글씨를 쓴다.
const inks = ["#3b7044", "#4877a3", "#3a618a", "#8b4a3d", "#2b3d68"];

// 마이 위로 리캡과 같은 여권이 올라와 펼쳐지고, 누른 동네의 스탬프가 찍힌다(chapter가 0이면 펼치기만 한다). 여권 속 스탬프를 누르면 뒤집혀 도장 모양 뒷면에 다 깬 날이 나온다.
export function PassportSheet({ chapter, close }: { chapter: number; close: () => void }) {
  const { state, stamps, cleared } = useGameStore();
  // 펼쳐 둔 동안 다시 그리지 않도록 연 순간의 기록을 쓴다.
  const [data] = useState(() => ({ ...makeRecap(state, stamps), blank: true }));
  const [picked, pick] = useState(chapter);
  // 스탬프마다 따로 뒤집혀 여러 개를 함께 펼쳐 둘 수 있다.
  const [flipped, flip] = useState<number[]>([]);
  const [hit, setHit] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const modal = useModal(leave);
  const motion = useDotMotion<HTMLDivElement>("passport");
  const { t, lang } = data.copy;
  const { areas, earned, missing, record } = myCopy(state.language);
  const list = games.filter((game) => game.chapter === picked);
  const got = !picked || stamps.includes(picked);

  // 도장이 닿는 순간 여권이 흔들리고 소리가 난다.
  function land() {
    if (hit) return;
    setHit(true);
    const context = state.sound ? wakeSound() : undefined;
    if (context) for (const sound of thud) playSound(context, context.destination, sound, context.currentTime);
  }

  // 여권이 내려간 다음에 닫는다.
  function leave() {
    if (leaving) return;
    if (!window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches) return close();
    setLeaving(true);
    window.setTimeout(close, 270);
  }

  return (
    <dialog {...modal} className="rm-dialog pr-passport" data-hit={hit || undefined} data-leaving={leaving || undefined} lang={lang}
      aria-label={t("passportArt", stamps.length)}
      onClick={(event) => {
        // 여권 바깥은 어디를 눌러도 닫힌다.
        if (!(event.target as Element).closest(".rc-passport > div")) leave();
      }}>
      <button type="button" aria-label={t("close")}><LineIcon name="close" /></button>
      <div className="pr-open" ref={motion}>
        <Passport data={data}>
          {marks.map(([x, y], i) => {
            const area = i + 1, mine = stamps.includes(area);
            // 날짜를 남기기 전에 받은 스탬프는 다 깬 날을 알 수 없어 여권의 입국일을 쓴다.
            const day = state.stampDays?.[area] ?? data.dates.start;
            return (
            <button type="button" key={area} aria-pressed={mine ? flipped.includes(area) : picked === area} data-flipped={flipped.includes(area) || undefined}
              onClick={() => {
                pick(area);
                if (mine) flip((now) => now.includes(area) ? now.filter((n) => n !== area) : [...now, area]);
              }}
              aria-label={`${areas[i]} · ${mine ? earned : missing}${mine ? ` · ${dots(day)}` : ""}`}
              style={{ "--x": x, "--y": y, "--ink": inks[i] } as CSSProperties}>
              {mine && (
                <span>
                  <img src={`/v8/stamp-${area}.webp`} alt="" data-slam={chapter === area || undefined} onAnimationEnd={land} />
                  <span style={{ backgroundImage: `url(/v8/back-${area}.webp)` }}>
                    <b>{areas[i]}</b>
                    <time dateTime={day}>{dots(day)}</time>
                  </span>
                </span>
              )}
            </button>
            );
          })}
        </Passport>
      </div>
      <p className="pr-record" role="status">
        {!got && <span>
          <strong>{areas[picked - 1]}</strong> {record(`${list.filter(({ code }) => cleared(code)).length} / ${list.length}`)}
          <small>{t("passportNoneText")}</small>
        </span>}
      </p>
    </dialog>
  );
}
