import { useState } from "react";
import { Link } from "react-router";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { asset } from "../../../shared/assets/room";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { chapters, gameTitle } from "../../games";
import { useGameStore } from "../../progress";
import { useCard } from "../hooks/useCard";
import { cardCount, cards, collected, kind, region, title } from "../model/cards";
import { Ticket } from "../ui/Ticket";
import { Art } from "../ui/Art";
import { achievements } from "../model/achievements";
import { Achievements } from "../ui/Achievements";

export function Collection() {
  const { state, cleared, completed, stars, canPlay } = useGameStore();
  const [tab, setTab] = useState<"cards" | "achievements">("cards");
  const awards = achievements({ best: state.best, cleared, stars, canPlay });
  const { open, modal } = useCard();
  const [filter, setFilter] = useState("전체");
  const [intro, setIntro] = useState(completed === 0 && !state.gift);
  const regions = [...chapters, "보너스"];
  return (
    <div className="rm-page rm-collection">
      <h1>
        도감{" "}
        <small>
          {tab === "cards" ? collected(cleared) : awards.filter((a) => a.earned).length} / {tab === "cards" ? cardCount : awards.length}
        </small>
      </h1>
      <div className="rm-collection-tabs" role="group" aria-label="도감 분류">
        <button type="button" aria-pressed={tab === "cards"} onClick={() => setTab("cards")}>카드</button>
        <button type="button" aria-pressed={tab === "achievements"} onClick={() => setTab("achievements")}>업적</button>
      </div>
      {tab === "achievements" ? <Achievements items={awards} /> : <>
      <Link className="rm-field" to={paths.search}>
        무엇을 찾고 있냥?
      </Link>
      <HorizontalScroll as="nav" className="rm-chips" aria-label="도감 지역 필터">
        {["전체", ...regions].map((label) => (
          <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
            {label}
          </button>
        ))}
      </HorizontalScroll>
      {filter === "전체" && <Ticket />}
      {regions
        .filter((label) => filter === "전체" || label === filter)
        .map((label) => {
          const group = cards.filter((c) => region(c.game) === label);
          return (
            <section key={label}>
              <h2>
                {label}
                <small>
                  카드 {group.filter((c) => cleared(c.game.code)).length} / {group.length}
                </small>
              </h2>
              <div className="rm-card-grid">
                {group.map((c) => (
                  <button key={c.game.code + kind(c)} onClick={() => open(c)} aria-label={cleared(c.game.code) ? `${title(c)} ${kind(c)} 카드` : `${gameTitle(c.game)} ${kind(c)} 카드 (잠김)`}>
                    <Art
                      name={title(c)}
                      place={c.place ? c.game : undefined}
                      locked={!cleared(c.game.code)}
                      size="lg"
                    />
                    <span>
                      <b>{cleared(c.game.code) ? title(c) : "???"}</b>
                      <small>{kind(c)}</small>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </>}
      {intro && (
        <Dialog kind="intro" label="도감 안내" close={() => setIntro(false)}>
          <img src={asset("book.webp")} alt="" />
          <h2>여기는 내 도감이야!</h2>
          <ul>
            <li>게임을 깨면 장소 카드와 물건 카드가 모여</li>
            <li>그림자를 누르면 어느 게임인지 알려줘</li>
            <li>카드를 누르면 서울 이야기가 나와</li>
          </ul>
          <Link className="v-btn" to={paths.exploration}>
            첫 카드 찾으러 가기
          </Link>
          <button aria-label="도감 둘러보기" onClick={() => setIntro(false)}>
            ×
          </button>
        </Dialog>
      )}
      {modal}
    </div>
  );
}
