import { useRecovery } from "../../base";
import { Art, cardCount, cards, collected, kind, title } from "../../collection";
import { chapters, games } from "../../games";
import { useGameStore } from "../../progress";
import { welcomeCopy } from "../model/copy";

// 확정 안내 시안 3188:16350, 3188:16558, 3188:17014에도 실제 플레이 기록만 사용합니다.
export const tourPages = ["discover", "base", "collection"] as const;
export type TourPage = (typeof tourPages)[number];

function MapPreview() {
  return (
    <section className="pr-map-example">
      <header className="dm-head">
        <span>내 위치</span>
      </header>
      <img src="/v8/popo.svg" alt="" />
    </section>
  );
}

function countdown(start?: string) {
  if (!start) return null;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = (Date.parse(start) - today) / 86400000;
  if (!Number.isInteger(days) || days < 0) return null;
  return days === 0 ? "D-DAY" : "D-" + days;
}

function BasePreview() {
  const { state, stamps } = useGameStore();
  const { completed, percent, finished, name, hint, action } = useRecovery();
  return (
    <section className="pr-base-example">
      <b>{countdown(state.trip?.start)}</b>
      <div>
        <span>보관함</span>
        <span>꾸미기</span>
      </div>
      <article>
        <strong>서울 데이터 복구율</strong>
        <b>{percent}%</b>
        <div>
          <span style={{ width: percent + "%" }} />
          {chapters.map((chapter, index) => (
            <i key={chapter} data-earned={stamps.includes(index + 1)} />
          ))}
          <i data-earned={finished} />
        </div>
        <small>{hint}</small>
      </article>
      <p>
        {action ?? "게임하기"}
        <small>{action ? name : (completed ? "이어서 하기 · " : "시작하기 · ") + name}</small>
      </p>
      <footer>
        방문 기념 아이템{" "}
        <span>
          {completed} / {games.length} 〉
        </span>
      </footer>
    </section>
  );
}

function CollectionPreview() {
  const { state, cleared } = useGameStore();
  const count = collected(cleared);
  const latest = state.runs.find((run) => run.first && cleared(run.code));
  const earned = cards.filter(({ game }) => cleared(game.code));
  const recent = earned.find((card) => !card.place && card.game.code === latest?.code);
  const slots = 12 - Number(state.gift);
  return (
    <section className="pr-collection-example">
      <h1>도감</h1>
      <p>
        모은 카드 {count} / {cardCount} · 수집률 {Math.round((count / cardCount) * 100)}%
      </p>
      <div>
        {["전체", "아이템", "방문 카드", "단어"].map((tab) => (
          <span key={tab}>{tab}</span>
        ))}
      </div>
      <article>
        {recent && (
          <>
            <Art name={title(recent)} size="sm" />
            <div>
              새로 획득<strong>{title(recent)}</strong>
            </div>
          </>
        )}
      </article>
      <ul>
        {state.gift && (
          <li>
            <img src="/v8/room/ticket.webp" alt="" width={97} />
            {welcomeCopy(state.language).ticket}
            <small>아이템</small>
          </li>
        )}
        {Array.from({ length: slots }, (_, index) => {
          const card = earned[index];
          return card ? (
            <li key={card.game.code + kind(card)}>
              {card === recent && <b>NEW</b>}
              <Art name={title(card)} place={card.place ? card.game : undefined} size="sm" />
              {title(card)}
              <small>{kind(card)}</small>
            </li>
          ) : (
            <li key={index}>???</li>
          );
        })}
      </ul>
    </section>
  );
}

export function TourScene({ page }: { page: TourPage }) {
  const Preview = { discover: MapPreview, base: BasePreview, collection: CollectionPreview }[page];
  return (
    <div className="pr-example" data-node-id={{ discover: "3188:16350", base: "3188:16558", collection: "3188:17014" }[page]} aria-hidden="true">
      <Preview />
    </div>
  );
}
