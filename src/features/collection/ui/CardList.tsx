import { useState } from "react";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { customizeState } from "../../../shared/navigation/state";
import type { Card } from "../api/cards";
import styles from "./CardList.module.scss";
export function CardList({ cards }: { cards: Card[] }) {
  const [id, setId] = useState<string>();
  const item = cards.find((c) => c.kind === "item" && c.id === id);
  return (
    <div className={styles.list}>
      {cards.map((c) =>
        c.kind === "place" ? (
          <Link key={"p" + c.id} to={href.place(c.id)}>
            장소 · {c.title}
          </Link>
        ) : (
          <button
            key={"i" + c.id}
            aria-expanded={id === c.id}
            onClick={() => setId(c.id)}
          >
            물건 · {c.title}
          </button>
        ),
      )}
      {item && (
        <aside>
          <strong>{item.title}</strong>
          <Link to={paths.customize} state={customizeState("items")}>
            방에 놓기
          </Link>
          <button onClick={() => setId(undefined)}>닫기</button>
        </aside>
      )}
    </div>
  );
}
