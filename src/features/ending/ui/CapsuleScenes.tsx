import type { CSSProperties } from "react";

const image = (name: string, className = name) => <img className={"rc-" + className} src={`/v8/recap/${name}.webp`} alt="" />;

// 통 속 캡슐의 위아래 색. 모양과 색은 피그마의 뽑기 기계와 같다.
const tones = [["#ffd35c", "#e8a33d"], ["#c9ee73", "#8fbf3f"], ["#b28cff", "#893fff"], ["#ff9a4a", "#ff7a1a"], ["#ff7ac0", "#ff3da5"], ["#6b6b70", "#1c1c1e"]];
// 물음표 캡슐이 빠진 뒤 내려앉은 자리와 각도, 처음 자리까지의 거리와 각도, 기다리는 시간(ms), 색. 단위는 유리 칸(228 × 216)의 px이다.
const pile = [
  [36, 180, 62, 0, 0, 4, 60, 0],
  [163, 181, 74, -1, -1, -6, 0, 2],
  [192, 125, -25, 0, -1, -8, 120, 3],
  [66, 129, 29, 0, -3, 10, 60, 4],
  [99, 184, -130, 29, -54, 52, 0, 5],
  [171, 82, -24, 1, -2, -14, 240, 1],
  [128, 130, 136, -28, -54, -58, 130, 2],
  [97, 74, 204, -61, -2, -110, 300, 0],
];

export function MachineScene() {
  return (
    <>
      <div className="rc-machine">
        {image("machine", "body")}
        <svg className="rc-glass" viewBox="0 0 228 216" shapeRendering="crispEdges">
          {pile.map(([x, y, turn, fromX, fromY, fromTurn, wait, tone], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <g className="rc-settle" style={{ "--x": fromX + "px", "--y": fromY + "px", "--turn": fromTurn + "deg", "--wait": wait + "ms" } as CSSProperties}>
                <g transform={`rotate(${turn}) translate(-32 -32)`}>
                  <path fill="#1c1240" d="M20 0h24v4h8v4h4v4h4v8h4v24h-4v8h-4v4h-4v4h-8v4H20v-4h-8v-4H8v-4H4v-8H0V20h4v-8h4V8h4V4h8z" />
                  <path fill={tones[tone][0]} d="M20 4h24v4h4v4h4v4h4v4h4v10H4V20h4v-4h4v-4h4V8h4z" />
                  <path fill={tones[tone][1]} d="M4 34h56v10h-4v4h-4v4h-4v4h-4v4H20v-4h-4v-4h-4v-4H8v-4H4z" />
                  <path fill="#ffffffbf" d="M20 18h4v8h-4z" />
                </g>
              </g>
            </g>
          ))}
          <image className="rc-drop" href="/v8/recap/ball.webp" x="66" y="152" width="64" height="64" />
          <path fill="#ffffff59" d="M12 12h12v120H12zM30 12h6v60h-6z" />
        </svg>
        <span className="rc-chute">{image("ball", "land")}</span>
      </div>
      {image("ball")}
    </>
  );
}

// 포포와 감은 눈. 그림은 16 × 17칸이고, 감을 때 눈 자리를 몸 색으로 덮고 선을 긋는다.
const popo = (className: string) => (
  <span className={"rc-popo " + className}>
    <img src="/v8/recap/hidden.webp" alt="" />
    <svg className="rc-blink" viewBox="0 0 16 17" shapeRendering="crispEdges">
      <path fill="#00e9a7" d="M2 4h10v6H2z" />
      <path fill="#1c1c1e" d="M3 7h3v1H3zM8 7h3v1H8z" />
    </svg>
  </span>
);
const halo = <span className="rc-halo" />;

export function CapsuleScene() {
  return <>{halo}{image("lid")}{popo("rc-inside")}{image("base")}</>;
}

export function HiddenScene() {
  return <>{halo}{popo("rc-new")}</>;
}
