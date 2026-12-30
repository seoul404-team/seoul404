import "../story.scss";
import { useEffect, useRef, useState } from "react";
import { popoColors } from "../../../shared/assets/popo";
import { common, languageKey, languages } from "../../../shared/i18n";
import { closeOnEscape } from "../../../shared/ui/Dialog";
import { comicCopy } from "../data/comics";
import { stories, talkCopy } from "../data/stories";
import { beep } from "./beep";

const noise = "▒#@%&*?!/\\";
const pause = (letter: string) =>
  ".…。".includes(letter) ? 110 : "!?,！？，、".includes(letter) ? 140 : letter === "\n" ? 120 : 0;

// 앱을 켜 둔 동안 다음 동네에서도 고른 대로 유지한다.
let savedAuto = true;
// 다 나온 문장을 읽을 시간. 영어는 같은 뜻에 글자가 많아 글자당 시간을 줄인다.
const readTime = (text: string, english: boolean) => 900 + text.length * (english ? 25 : 60);

type Props = { chapter: number; color: number; language: string; sound: boolean; onDone: () => void };

// 한 글자씩 나오고 읽을 시간이 지나면 다음 대사로 넘어간다. 누르면 바로 넘길 수 있다.
// 마지막 대사는 놓치지 않게 누를 때까지 기다린다.
export function Talk({ chapter, color, language: stored, sound, onDone }: Props) {
  const lines = stories[chapter - 1];
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(savedAuto);
  const [typed, setTyped] = useState({ index: 0, text: "", done: false });
  const line = lines[index];
  const { who, mood } = line;
  const language = languageKey(stored);
  const at = languages.indexOf(language);
  const text = line.text[at];
  const name = who === "popo" || who === "cat" ? talkCopy[who][at] : undefined;
  const shown = typed.index === index ? typed : { text: "", done: false };
  const box = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  useEffect(() => box.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    let count = 0;
    const speed = (who === "sound" ? 34 : who === "action" ? 26 : 38) * (mood === "sad" ? 1.8 : 1);
    function step() {
      const letter = text[count++];
      const done = count >= text.length;
      let part = text.slice(0, count);
      if (who === "sound")
        for (let i = Math.min(4, text.length - count); i > 0; i--) part += noise[Math.floor(Math.random() * noise.length)];
      setTyped({ index, text: part, done });
      if (sound && letter.trim() && count % 2) {
        if (who === "sound") beep(900 + Math.random() * 600, 300, 0.04, "square", 0.025);
        else if (who === "cat") beep(520, 470, 0.03, "square", 0.018);
        else if (who === "popo") beep(760, 700, 0.03, "square", 0.018);
      }
      if (!done) timer.current = window.setTimeout(step, speed + pause(letter));
    }
    timer.current = window.setTimeout(step, mood === "surprised" ? 120 : 60);
    return () => clearTimeout(timer.current);
  }, [index, text, who, mood, sound]);
  const waiting = auto && shown.done && index < lines.length - 1;
  useEffect(() => {
    if (!waiting) return;
    const next = setTimeout(() => setIndex(index + 1), readTime(text, language === languages[1]));
    return () => clearTimeout(next);
  }, [waiting, index, text, language]);
  function advance() {
    if (!shown.done) {
      clearTimeout(timer.current);
      setTyped({ index, text, done: true });
    } else if (index < lines.length - 1) setIndex(index + 1);
    else onDone();
  }
  const cast = [
    { id: "popo", image: `/v8/explore/popo-${popoColors[color] ? color : 0}.webp`, frames: 8, on: who === "popo" || who === "action" },
    ...(lines.some((l) => l.who === "cat") ? [{ id: "cat", image: "/v8/story/white-cat.webp", frames: 2, on: who === "cat" }] : []),
  ];
  return (
    <div
      className="st-talk"
      role="dialog"
      lang={common[language].lang}
      aria-label={talkCopy.label[at]}
      onKeyDown={closeOnEscape(onDone)}
    >
      <button
        type="button"
        className="v-skip st-auto"
        aria-pressed={auto}
        onClick={() => {
          savedAuto = !auto;
          setAuto(savedAuto);
        }}
      >
        {comicCopy.auto[at]}
      </button>
      <button type="button" className="v-skip" onClick={onDone}>SKIP</button>
      <div className="st-cast" aria-hidden="true">
        {cast.map(({ id, image, frames, on }) => (
          <span key={id} className="st-actor" data-who={id} data-off={!on || undefined}>
            <span key={on ? index : "off"} data-mood={on ? mood ?? "calm" : undefined}>
              <i style={{ backgroundImage: `url("${image}")`, backgroundSize: frames * 100 + "% 100%", ["--blink" as string]: 100 / (frames - 1) + "%" }} />
            </span>
          </span>
        ))}
      </div>
      <button
        type="button"
        className="st-box"
        ref={box}
        key={mood === "surprised" ? "shake" + index : "box"}
        data-who={who}
        data-mood={mood}
        aria-label={(name ? name + ": " : "") + text.replaceAll("\n", " ")}
        onClick={advance}
      >
        {name && <b>{name}</b>}
        <span>{shown.text}</span>
        <small>
          {index + 1} / {lines.length}
          <i hidden={!shown.done}>▼</i>
        </small>
      </button>
    </div>
  );
}
