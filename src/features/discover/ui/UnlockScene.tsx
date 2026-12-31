import { useEffect, useLayoutEffect, useRef } from "react";
import { PlaceVisual, type Place } from "../../places";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { unlockBeats, type UnlockStep } from "../hooks/useUnlockScene";
import "./unlockScene.scss";

const { hold, drop, rise } = unlockBeats;
// 지도를 덮은 어둠을 18px 칸으로 나눠, 핀에서 가까운 칸부터 희게 켜졌다가 사라지게 한다.
const cell = 18, fade = 420, speed = 0.85;
const night = [14, 12, 32], white = [255, 255, 255];
const light = [[0, night, 0.62], [0.22, white, 0.92], [0.55, white, 0.6], [1, white, 0]] as const;

function paint(canvas: HTMLCanvasElement, center: { x: number; y: number }, time: number) {
  const context = canvas.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    const away = Math.hypot((x + 0.5) * cell - center.x, (y + 0.5) * cell - center.y);
    const p = Math.min(1, Math.max(0, (time - away / speed - (x * 7 + y * 13) % 11 * 5) / fade));
    const at = p < light[1][0] ? 0 : p < light[2][0] ? 1 : 2;
    const [start, from, alpha] = light[at], [end, to, nextAlpha] = light[at + 1];
    const mix = (a: number, b: number) => a + (b - a) * (p - start) / (end - start);
    context.fillStyle = `rgb(${from.map((value, i) => Math.round(mix(value, to[i]))).join(" ")} / ${mix(alpha, nextAlpha)})`;
    context.fillRect(x, y, 1, 1);
  }
}

// 받은 장소 카드가 지도로 들어가 핀이 되고, 그 자리에서 빛이 번지며 지도가 밝아진다. 누르면 건너뛴다.
export function UnlockScene({ place, from, step, change, skip }: {
  place: Place; from?: [left: number, top: number, width: number]; step: UnlockStep; change: (step: UnlockStep) => void; skip: () => void;
}) {
  const { tr } = useDiscoveryCopy();
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const center = useRef({ x: 0, y: 0 });

  useLayoutEffect(() => {
    const box = root.current!.getBoundingClientRect();
    canvas.current!.width = Math.ceil(box.width / cell);
    canvas.current!.height = Math.ceil(box.height / cell);
    Object.assign(canvas.current!.style, { width: canvas.current!.width * cell + "px", height: canvas.current!.height * cell + "px" });
    paint(canvas.current!, center.current, -1);
    if (from) Object.assign(card.current!.style, { left: from[0] - box.left + "px", top: from[1] - box.top + "px", width: from[2] + "px", translate: "none" });
  }, [from]);

  useEffect(() => {
    if (step === "fly") {
      let landing = 0;
      const start = window.setTimeout(() => {
        const target = root.current!.parentElement!.querySelector<HTMLElement>(".sm-pin[data-reveal=true] .sm-secret, .sm-no-point .sm-secret");
        if (!target) return change("done");
        const box = root.current!.getBoundingClientRect(), end = target.getBoundingClientRect();
        const sheet = card.current!.querySelector<HTMLElement>(".sm-unlock-paper")!, frame = card.current!.querySelector("i")!;
        const picture = sheet.querySelector("span")!;
        const paper = sheet.getBoundingClientRect(), art = picture.getBoundingClientRect();
        center.current = { x: end.left + end.width / 2 - box.left, y: end.top + end.height / 2 - box.top };
        Object.assign(pin.current!.style, { left: center.current.x + "px", top: center.current.y + "px" });
        // 그림의 가운데를 붙잡고 줄이면서 종이를 둥글게 접고, 뒤에서 색 선과 뾰족한 끝이 함께 자라 도착할 때는 이미 핀 모양이다.
        const x = art.left + art.width / 2 - paper.left, y = art.top + art.height / 2 - paper.top;
        const size = target.offsetHeight, scale = (size - 8) / art.height, half = size / 2 / scale;
        const [top, right, bottom, left] = [y - half, paper.width - x - half, paper.height - y - half, x - half].map(value => value + "px");
        const line = 2 / scale, accent = getComputedStyle(pin.current!, "::before").borderLeftColor;
        const timing = { duration: drop, easing: "cubic-bezier(.5,0,.35,1)", fill: "both" } as const;
        const tip = frame.firstElementChild as HTMLElement;
        Object.assign(tip.style, { width: half + line + "px", height: half + line + "px", borderWidth: `0 0 ${line}px ${line}px` });
        card.current!.style.transformOrigin = x + "px " + y + "px";
        card.current!.animate?.([
          { transform: "none" },
          { transform: `translate(${center.current.x + box.left - paper.left - x}px, ${center.current.y + box.top - paper.top - y}px) scale(${scale})` },
        ], timing);
        sheet.animate?.([{ clipPath: "inset(-4px round 0px)" }, { clipPath: `inset(${top} ${right} ${bottom} ${left} round ${half}px)` }], timing);
        frame.animate?.([
          { top: "0px", right: "0px", bottom: "0px", left: "0px", borderRadius: "0px", boxShadow: "0 0 0 0px transparent" },
          { top, right, bottom, left, borderRadius: half + "px", boxShadow: `0 0 0 ${line}px ${accent}` },
        ], timing);
        // 종이가 거의 둥글어질 때까지 끝은 뒤에 숨어 있는다.
        const hidden = { borderBottomLeftRadius: half + line + "px", scale: "0.85" };
        tip.animate?.([
          { ...hidden, borderColor: "transparent" }, { ...hidden, offset: 0.6 },
          { borderBottomLeftRadius: 8 / scale + "px", scale: "1", borderColor: accent },
        ], timing);
        picture.animate?.([{ clipPath: "inset(0px 0px round 0px)" }, { clipPath: `inset(0px ${(art.width - art.height) / 2}px round ${art.height / 2}px)` }], timing);
        picture.firstElementChild!.animate?.([{ width: art.width + "px", marginLeft: "0px" }, { width: art.height + "px", marginLeft: (art.width - art.height) / 2 + "px" }], timing);
        landing = window.setTimeout(() => change("light"), drop);
      }, hold);
      return () => { clearTimeout(start); clearTimeout(landing); };
    }
  }, [step, change]);

  const lit = step !== "fly";
  useEffect(() => {
    if (!lit) return;
    const began = performance.now(), { x, y } = center.current;
    const { width, height } = canvas.current!;
    const length = Math.hypot(Math.max(x, width * cell - x), Math.max(y, height * cell - y)) / speed + 50 + fade;
    let frame = requestAnimationFrame(function draw() {
      const time = performance.now() - began;
      if (time > length) return change("done");
      paint(canvas.current!, { x, y }, time);
      frame = requestAnimationFrame(draw);
    });
    const timer = window.setTimeout(() => change("card"), rise);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [lit, change]);

  return <div ref={root} className="sm-unlock" data-step={step} data-pin-category={place.category} aria-hidden="true" onClick={skip}>
    <canvas ref={canvas} />
    <i className="sm-unlock-night" />
    <span ref={pin} className="sm-secret"><PlaceVisual place={place} alt="" draggable={false} /></span>
    <div ref={card} className="sm-unlock-card" data-pop={!from}>
      <i><b /></i>
      <div className="sm-unlock-paper">
        <span><PlaceVisual place={place} alt="" draggable={false} /></span>
        <strong>{tr(place.name)}</strong>
      </div>
    </div>
  </div>;
}
