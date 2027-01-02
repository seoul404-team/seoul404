import "../story.scss";
import { useEffect, useRef, useState } from "react";
import { common, languageKey, languages } from "../../../shared/i18n";
import { closeOnEscape } from "../../../shared/ui/Dialog";
import { comicCopy, comics, type ComicArt } from "../data/comics";
import { beep } from "./beep";

// 131 × 233 그림에서 검은 바깥 테두리 안쪽과, 칸을 나누는 사선의 [왼쪽 끝, 오른쪽 끝] 높이. 다섯 장이 같다.
const left = 5, top = 4, artWidth = 121, artHeight = 223;
const slants = [[75.55, 46.5], [105.59, 131.5], [193.61, 161.42]];
const margin = { side: 24, top: 72, bottom: 56 };
// 다음으로 가는 버튼이 있으면 그림 아래에 들어갈 자리를 비운다.
const buttonBottom = 124;
// 켜 둔 자동 넘김은 다음 컷씬에도 이어진다.
let savedAuto = false;

function layout(width: number, height: number, below: number) {
  const { side, top: above } = margin;
  const scale = Math.min((width - 2 * side) / (artWidth + 2), (height - above - below) / (artHeight + 2));
  const x = (width - artWidth * scale) / 2;
  const y = above + (height - above - below - (artHeight + 2) * scale) / 2 + scale;
  return { scale, x, y, bottom: y + artHeight * scale };
}

function paint(
  g: CanvasRenderingContext2D, width: number, height: number, below: number, comic: ComicArt,
  art: HTMLImageElement, motion: HTMLImageElement, entered: number[], now: number, still: boolean,
) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, width, height);
  if (!art.complete || !art.naturalWidth) return;
  const { scale: s, x: L, y: T, bottom } = layout(width, height, below);
  const R = L + artWidth * s;
  const toY = (y: number) => T + (y - top) * s;
  const slantAt = ([a, b]: number[], x: number) => a + ((b - a) * (x + 0.5 - left)) / artWidth;
  const edge = (slant: number[], x: number) => toY(slantAt(slant, left + (x - L) / s) - 0.2);
  const row = (slant: number[], x: number) => Math.round(slantAt(slant, x) - 2.2);
  entered.forEach((start, panel) => {
    const above = panel ? slants[panel - 1] : undefined;
    const under = panel < comic.panels - 1 ? slants[panel] : undefined;
    const time = now - start;
    // 첫 칸은 바로, 다음 칸은 오른쪽과 왼쪽에서 번갈아 빠르게 들어온다.
    const t = still ? 1 : Math.min(1, time / 300);
    const offset = panel && t < 1 ? (panel % 2 ? 1 : -1) * 2 ** (-10 * t) * width * 1.1 : 0;
    g.save();
    g.translate(offset, 0);
    g.beginPath();
    g.moveTo(-2, above ? edge(above, -2) : -2);
    g.lineTo(width + 2, above ? edge(above, width + 2) : -2);
    g.lineTo(width + 2, under ? edge(under, width + 2) : height + 2);
    g.lineTo(-2, under ? edge(under, -2) : height + 2);
    g.closePath();
    g.clip();
    g.fillStyle = "#fff";
    g.fillRect(-4, -4, width + 8, height + 8);
    g.drawImage(art, left, top, artWidth, artHeight, L, T, artWidth * s, artHeight * s);
    if (!still && motion.complete && motion.naturalWidth)
      for (const { panel: on, at: [x, y, w, h], frames, timeline } of comic.motions) {
        if (on !== panel) continue;
        let rest = time % timeline.reduce((sum, [, ms]) => sum + ms, 0);
        const frame = timeline.find(([, ms]) => (rest -= ms) < 0)?.[0];
        if (frame) g.drawImage(motion, frames[frame - 1], 0, w, h, L + (x - left) * s, toY(y), w * s, h * s);
      }
    const crumbs = comic.crumbs;
    if (!still && crumbs?.panel === panel)
      for (let i = 0; i < 5; i++) {
        const cycle = 1.5, seconds = time / 1000, fall = ((seconds + (i * cycle) / 5) % cycle) / 0.85;
        if (fall > 1) continue;
        const x = crumbs.left + ((i * 7 + Math.floor(seconds / cycle) * 3) % (crumbs.right - crumbs.left + 1));
        g.fillStyle = crumbs.colors[i % crumbs.colors.length];
        g.fillRect(L + (Math.round(x + fall * (i % 2 ? 2 : -2)) - left) * s,
          toY(Math.round(crumbs.from + fall * fall * (crumbs.to - crumbs.from))), s, s);
      }
    // 옆 테두리는 사선에서 끊어 칸과 칸 사이를 비운다.
    g.fillStyle = "#000";
    for (const [x, column] of [[L - s, left], [R, left + artWidth - 1]]) {
      const from = above ? toY(row(above, column) + 3) : T - s;
      g.fillRect(x, from, s, (under ? toY(row(under, column) + 1) : bottom + s) - from);
    }
    if (!above) g.fillRect(L - s, T - s, R - L + 2 * s, s);
    if (!under) g.fillRect(L - s, bottom, R - L + 2 * s, s);
    g.restore();
  });
}

type Props = {
  chapter: number; language: string; sound: boolean;
  // 마지막 칸에 나오는 버튼 이름. 없으면 마지막 칸을 눌러 닫는다.
  nextLabel?: string;
  // 다음 게임으로 갈 때만 카드 화면과 같은 화살표를 붙인다.
  nextArrow?: boolean;
  onDone: () => void;
};

export function ComicStrip({ chapter, language: stored, sound, nextLabel, nextArrow, onDone }: Props) {
  const comic = comics[chapter - 1];
  const language = languageKey(stored);
  const { lang } = common[language];
  const at = languages.indexOf(language);
  const t = (id: keyof typeof comicCopy) => comicCopy[id][at];
  const [panel, setPanel] = useState(0);
  const [auto, setAuto] = useState(savedAuto);
  const canvas = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLButtonElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const entered = useRef<number[]>([]);
  const last = panel === comic.panels - 1;
  const below = nextLabel ? buttonBottom : margin.bottom;
  const showNext = !!nextLabel && last;
  useEffect(() => page.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    const element = canvas.current!;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches !== false;
    const art = new Image(), motion = new Image();
    art.src = `/v8/story/comic-${chapter}.webp`;
    motion.src = `/v8/story/comic-${chapter}-motion.webp`;
    entered.current = [performance.now()];
    let frame = 0;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      const { clientWidth: width, clientHeight: height } = element;
      const ratio = window.devicePixelRatio || 1;
      if (!width || !height) return;
      const w = Math.round(width * ratio), h = Math.round(height * ratio);
      if (element.width !== w || element.height !== h) {
        element.width = w;
        element.height = h;
        const { bottom, scale } = layout(width, height, below);
        if (hint.current) hint.current.style.top = Math.round(bottom + scale + 16) + "px";
      }
      const g = element.getContext("2d");
      if (!g) return;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(g, width, height, below, comic, art, motion, entered.current, now, still);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [chapter, comic, below]);
  function show(next: number) {
    // 건너뛴 칸도 함께 채운다.
    for (let i = panel + 1; i <= next; i++) entered.current[i] = performance.now();
    if (sound) beep(next % 2 ? 1500 : 1300, 260, 0.16, "triangle", 0.045);
    setPanel(next);
  }
  // 건너뛰어도 다음으로 가는 버튼이 있는 마지막 칸에서 멈춘다.
  const skip = () => {
    if (!nextLabel || last) return onDone();
    show(comic.panels - 1);
    // 누른 SKIP이 사라지므로 처음처럼 만화로 포커스를 돌려 Esc와 Tab이 이어지게 한다.
    page.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!auto || last) return;
    const timer = setTimeout(() => show(panel + 1), 1700);
    return () => clearTimeout(timer);
  });
  return (
    <div
      className="st-comic"
      role="dialog"
      aria-label={t("label")}
      onKeyDown={closeOnEscape(skip)}
    >
      <button
        type="button"
        className="st-page"
        ref={page}
        aria-label={`${comic.alt[at]} ${panel + 1} / ${comic.panels}`}
        onClick={() => {
          // 두 번 눌러 칸이 한꺼번에 넘어가는 것을 막는다.
          if (performance.now() - entered.current[panel] < 320) return;
          if (!last) show(panel + 1);
          else if (!showNext) onDone();
        }}
      >
        <canvas ref={canvas} />
      </button>
      {showNext ? <button type="button" className="st-next" data-arrow={nextArrow || undefined} lang={lang} onClick={onDone}>{nextLabel}</button> : <>
      <button
        type="button"
        className="v-skip st-auto"
        lang={lang}
        aria-pressed={auto}
        onClick={() => {
          savedAuto = !auto;
          setAuto(savedAuto);
        }}
      >
        {t("auto")}
      </button>
      <button type="button" className="v-skip" onClick={skip}>SKIP</button>
      <p ref={hint} lang={lang}>{t(last ? "back" : "next")}</p>
      </>}
    </div>
  );
}
