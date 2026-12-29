import { baseCopy } from "../data/copy";
import type { CSSProperties } from "react";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { chapters, games } from "../../games";
import { portraitSrc } from "../../my";
import { useGameStore } from "../../progress";
import { popoColors } from "../../../shared/assets/popo";
import { nodes, traces } from "../data/recovery";

const chips = [
  [32, 44],
  [286, 44],
  [298, 318],
  [159, 390],
  [20, 318],
];
const glow = "var(--popo-glow)";
const color = (lit: boolean, active: boolean) => (lit ? glow : active ? "#fff" : "#545457");

export function RecoveryBoard() {
  const { state, completed, cleared, next, pendingChapter } = useGameStore();
  const { t, label } = baseCopy(state.language);
  // 몸과 같은 색 위에서는 포포가 묻힌다. 검정과 라임은 서로 뒤집고, 나머지는 연한 색을 깐다.
  const ground = ["검정", "라임"].includes(popoColors[state.color]?.name ?? "검정") ? "var(--popo-mark)" : "var(--popo-soft)";
  const active = completed === games.length || pendingChapter ? undefined : next;
  return (
    <div className="rm-board" role="group" aria-label={t("board")}>
      <svg viewBox="0 0 382 460" aria-hidden="true">
        <rect width="382" height="460" rx="5" fill="#1c1c1e" />
        {[
          [18, 18],
          [364, 18],
          [18, 442],
          [364, 442],
        ].map(([x, y]) => (
          <circle key={x + "-" + y} cx={x} cy={y} r="4" stroke="#48484a" strokeWidth="3" />
        ))}
        <text x="191" y="44" fontSize="26" fill="#adadb2" textAnchor="middle">
          SEOUL404
        </text>
        {games.map(({ code }, i) => {
          const [x, y] = nodes[i];
          const lit = cleared(code);
          const fill = lit ? "currentColor" : color(false, active === code);
          return (
            <g key={code} style={{ color: glow }}>
              <path d={traces[i]} stroke={fill} strokeWidth="3.5" fill="none" />
              <rect x={x - 4} y={y - 4} width="8" height="8" fill="#1c1c1e" />
              <path
                d="M-6-4h2v-2h8v2h2v8h-2v2h-8v-2h-2Z M-2-2v4h4v-4Z"
                transform={"translate(" + x + "," + y + ")"}
                fill={fill}
                fillRule="evenodd"
              />
            </g>
          );
        })}
        <g style={{ fill: glow }}>
          {Array.from({ length: 10 }, (_, i) => (
            <g key={i}>
              <rect x={143 + i * 10} y="158" width="5" height="130" />
              <rect x="124" y={177 + i * 10} width="134" height="5" />
            </g>
          ))}
          <rect x="131" y="165" width="120" height="120" />
          <rect x="137" y="171" width="108" height="108" fill="#1c1c1e" />
          <rect x="141" y="175" width="100" height="100" style={{ fill: ground }} />
        </g>
        <image
          href={portraitSrc(state.color)}
          x="159"
          y="192"
          width="64"
          height="68"
        />
      </svg>
      {chips.map(([x, y], i) => {
        const chapter = i + 1;
        const list = games.filter((g) => g.chapter === chapter);
        const count = list.filter((g) => cleared(g.code)).length;
        return (
          <Link
            key={chapter}
            to={paths.gameList}
            state={{ chapter }}
            style={
              {
                left: (x / 382) * 100 + "%",
                top: (y / 460) * 100 + "%",
                "--chip": color(
                  count === list.length,
                  list.some((g) => g.code === active),
                ),
              } as CSSProperties
            }
            aria-label={label(chapters[i]) + " " + t("games") + " " + count + " / " + list.length}
          >
            <span>{label(chapters[i])}</span>
            <b>
              {count}/{list.length}
            </b>
          </Link>
        );
      })}
    </div>
  );
}
