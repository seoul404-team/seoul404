import { popoColors } from "../assets/popo";
import styles from "./EmptyPopo.module.scss";

type Props = {
  kind: "places" | "guides" | "saved";
  color: number;
  title: string;
  hint: string;
};

export function EmptyPopo({ kind, color, title, hint }: Props) {
  const fur = popoColors[color] ?? popoColors[0];
  const search = kind === "places";
  const saved = kind === "saved";
  return (
    <section className={styles.empty} data-kind={kind}>
      <svg aria-hidden="true" viewBox="0 0 48 36" shapeRendering="crispEdges">
        <path fill="#ebebee" d="M7 31h34v2h-5v1H12v-1H7z"/>
        <path fill={fur.glowSide} d="M6 9h1v2h2v1H7v2H6v-2H4v-1h2zM38 3h1v2h2v1h-2v2h-1V6h-2V5h2z"/>
        <path fill={fur.body} d="M28 27h8v-1h2v-3h1v-3h3v1h1v5h-1v2h-2v2h-3v1h-9z"/>
        <path fill={fur.feet} d="M38 27h2v-2h2v2h-1v2h-3v1h-5v-1h5z"/>
        <g transform={search ? "translate(-4 0)" : undefined}>
          <path fill={fur.body} d="M14 11V4h1V3h4v1h1v2h1v1h6V6h1V4h1V3h4v1h1v7h1v9h-1v2h-2v2h1v7h-2v1H17v-1h-2v-7h1v-2h-2v-2h-1v-9z"/>
          <path fill={fur.ears} d="M16 5h2v2h1v1h-3zM32 5h-2v2h-1v1h3z"/>
          <path fill="white" d="M17 12h1v-1h4v1h1v6h-1v1h-4v-1h-1zM25 12h1v-1h4v1h1v6h-1v1h-4v-1h-1z"/>
          <path fill="#17171b" transform={search ? "translate(1 0)" : "translate(0 1)"} d="M19 13h3v5h-3zM27 13h3v5h-3z"/>
          <path fill={fur.feet} d="M15 29h5v2h-5zM28 29h5v2h-5z"/>
        </g>
        {search ? <g>
          <path fill="#22232b" d="M34 19h4v3h3v3h3v5h-5v-3h-3v-3h-2z"/>
          <path fill="#ffbe47" d="M37 23h2v2h2v2h2v2h-3v-2h-2v-2h-1z"/>
          <path fill="#292a33" d="M24 6h9v1h2v2h2v2h1v9h-1v2h-2v2h-2v1h-9v-1h-2v-2h-2v-2h-1v-9h1V9h2V7h2z"/>
          <path fill="#c5edff" d="M24 9h9v2h2v2h1v5h-1v2h-2v2h-9v-2h-2v-2h-1v-5h1v-2h2z"/>
          <path fill="white" d="M22 11h6v9h-6zM31 11h2v2h-2zM33 13h1v3h-1z"/>
          <path fill="black" d="M24 12h4v7h-4z"/>
          <path fill={fur.body} d="M36 26h4v1h1v3h-1v1h-5v-4h1z"/>
        </g> : saved ? <g>
          <path fill="#8a492c" d="M10 20h28v12H10z"/>
          <path fill="#b86c38" d="M12 21h24v5H12z"/>
          <path fill="#ffbd63" d="M11 24h26v7H11z"/>
          <path fill="#e68b42" d="M27 24h10v7H27z"/>
          <path fill="#ffe3a2" d="M11 23h16v1H11zM17 24h4v4h-4zM9 21h4v2h-2v2H6v-2h3zM35 21h4v2h3v2h-5v-2h-2z"/>
          <path fill={fur.body} d="M14 20h5v3h-1v1h-3v-1h-1zM29 20h5v3h-1v1h-3v-1h-1z"/>
        </g> : <g>
          <path fill="#33313f" d="M8 21h11v1h4v1h2v-1h4v-1h11v11H27v1h-6v-1H8z"/>
          <path fill={fur.glow} d="M9 22h11v2h8v-2h11v9H27v1h-6v-1H9z"/>
          <path fill="#fff9e9" d="M11 20h8v1h4v9h-3v-1h-9zM37 20h-8v1h-4v9h3v-1h9z"/>
          <path fill="#bcafb0" d="M13 23h7v1h-7zM13 26h5v1h-5zM28 23h7v1h-7zM28 26h6v1h-6z"/>
          <path fill="#fa625d" d="M30 27h2v6h-2z"/>
        </g>}
      </svg>
      <div role="status"><h3>{title}</h3><p>{hint}</p></div>
    </section>
  );
}
