import "../intro.scss";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { asset } from "../../../shared/assets/room";
import { useBack } from "../../../shared/navigation/useBack";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { chapters, gameTitle } from "../../games";
import { useGameStore } from "../../progress";
import { useCard } from "../hooks/useCard";
import { cardCount, cards, collected, kind, region, title } from "../model/cards";
import { Ticket } from "../ui/Ticket";
import { CardArt } from "../ui/CardArt";
import { achievements } from "../model/achievements";
import { Achievements } from "../ui/Achievements";

const regions = [...chapters, "보너스"];
const filters = ["전체", ...regions];

function Introduction({ close }: { close: () => void }) {
  return (
    <Dialog kind="intro" label="도감 안내" close={close}>
      <div className="rm-intro-background" aria-hidden="true">
        <b>도감</b>
        {["food", "ramen", "bench", "", "drone", "", "ramen", "", "food", "view", "drone", "food"].map((icon, i) => (
          <span key={i}>
            {icon && (icon === "food"
              ? <img src={asset("food.svg")} alt="" />
              : <img src={`/v8/confirmed/achievement-${icon}-locked.webp`} width="72" height="60" alt="" />)}
          </span>
        ))}
      </div>
      <div className="rm-intro-card" data-node-id="3188:13450">
        <img width="72" height="72" src={asset("book.webp")} alt="" />
        <h2 tabIndex={-1}>여기는 내 도감이야!</h2>
        <ul>
          <li>게임을 깨면 장소 카드와 물건 카드가 모여</li>
          <li>그림자를 누르면 어느 게임인지 알려줘</li>
          <li>카드를 누르면 서울 이야기가 나와</li>
        </ul>
        <button className="v-btn" aria-label="도감 둘러보기" onClick={close}>도감 보기</button>
      </div>
    </Dialog>
  );
}

export function Collection() {
  const { state, cleared, completed, stars, canPlay } = useGameStore();
  const { state: incoming } = useLocation();
  const navigate = useNavigate();
  const back = useBack(paths.exploration);
  const reward = cards.find((card) =>
    card.game.code === incoming?.code && card.place === incoming?.place && cleared(card.game.code),
  );
  const [tab, setTab] = useState<"cards" | "achievements">("cards");
  const savedFilter = filters.find((label) => label === incoming?.filter);
  const filter = reward ? region(reward.game) : savedFilter ?? "전체";
  const select = (label: string) => navigate(paths.collection, { replace: true, state: { filter: label } });
  const intro = !completed && !savedFilter && !incoming?.welcomeTour;
  const activeFilter = useRef<HTMLButtonElement>(null);
  const { open, modal } = useCard(reward?.place === false ? reward : undefined);
  const focusedCard = useRef<HTMLButtonElement>(null);
  const awards = achievements({ best: state.best, cleared, stars, canPlay });
  const showCards = tab === "cards" && !(incoming?.welcomeTour && incoming.achievements);
  const count = showCards ? collected(cleared) : awards.filter((award) => award.earned).length;
  useEffect(() => {
    activeFilter.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [filter, showCards]);
  useEffect(() => {
    if (!reward) return;
    focusedCard.current?.scrollIntoView?.({ block: "nearest" });
    if (reward.place) focusedCard.current?.focus({ preventScroll: true });
    // 보상 딥링크는 한 번 소비해 상세나 검색에서 돌아올 때 시트를 다시 열지 않는다.
    void navigate(paths.collection, { replace: true, state: { filter: region(reward.game) } });
  }, [navigate, reward]);

  return (
    <div className="rm-page rm-collection" data-node-id={showCards ? completed ? "3188:13524" : "3645:19926" : "3673:23342"}>
      <h1>
        <button aria-label="뒤로" className="rm-book-back" onClick={back}><LineIcon name="chevron-right" size={20} /></button>
        {showCards ? "탐사도감" : "도감"}
        <small>{count} / {showCards ? cardCount : awards.length}</small>
      </h1>
      <div className="rm-collection-tabs" role="group" aria-label="도감 분류">
        <button type="button" aria-pressed={showCards} onClick={() => setTab("cards")}>카드</button>
        <button type="button" data-tour="achievements-tab" aria-pressed={!showCards} onClick={() => setTab("achievements")}>업적</button>
      </div>
      {showCards ? (
        <>
          <Link className="rm-field" to={paths.search}>
            <LineIcon name="search" size={20} />무엇을 찾고 있냥?
          </Link>
          <HorizontalScroll as="nav" className="rm-chips" aria-label="도감 지역 필터">
            {filters.map((label) => (
              <button key={label} ref={filter === label ? activeFilter : undefined} aria-pressed={filter === label} onClick={() => select(label)}>
                {label}
              </button>
            ))}
          </HorizontalScroll>
          {regions.filter((label) => filter === "전체" || label === filter).map((label) => {
            const group = cards.filter((c) => region(c.game) === label);
            return (
              <section key={label}>
                <h2>
                  {label}
                  <small>카드 {group.filter((c) => cleared(c.game.code)).length} / {group.length}</small>
                </h2>
                <div className="rm-card-grid">
                  {group.map((c) => {
                    const earned = cleared(c.game.code);
                    return (
                      <button
                        key={c.game.code + kind(c)}
                        data-tour={c === cards[0] ? "card-place" : c === cards[1] ? "card-item" : undefined}
                        ref={c === reward ? focusedCard : undefined}
                        onClick={() => open(c)}
                        aria-label={earned ? `${title(c)} ${kind(c)} 카드` : `${gameTitle(c.game)} ${kind(c)} 카드 (잠김)`}
                      >
                        <CardArt card={c} locked={!earned} />
                        <span>
                          <b>{earned ? title(c) : "???"}</b>
                          <small>{kind(c)}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {filter === "전체" && <Ticket />}
        </>
      ) : <Achievements items={awards} />}
      {intro && <Introduction close={() => select("전체")} />}
      {modal}
    </div>
  );
}
