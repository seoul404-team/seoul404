import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { href, paths } from "../../shared/navigation/paths";
import { chapters, games, useGameStore, type Game } from "../store";
import { Art, asset, cardCount, collected, Dialog, findPlace } from "./art";

type Card = { game: Game; place: boolean };
const region = (g: Game) => chapters[g.chapter - 1] ?? "보너스";
const title = ({ game, place }: Card) => (place ? game.place : game.item);
const kind = ({ place }: Card) => (place ? "장소" : "물건");
const cards = games.flatMap((game) =>
  game.place
    ? [
        { game, place: true },
        { game, place: false },
      ]
    : [{ game, place: false }],
);

function CardDialog({ card, close }: { card: Card; close: () => void }) {
  const { cleared } = useGameStore();
  const { game, place } = card;
  const dest = findPlace(game);
  if (!cleared(game.code))
    return (
      <Dialog close={close} label="아직 못 얻은 카드">
        <div className="rm-locked">
          <Art name={title(card)} place={place ? game : undefined} locked />
          <h2>아직 못 얻은 카드야</h2>
          <p>
            {region(game)} · {game.place && "장소 카드 + "}물건 카드
            <br />
            {game.code} {game.name}에서 별 1개를 받으면 얻어요
          </p>
          <Link className="v-btn" to={paths.exploration} state={{ code: game.code }}>
            게임하러 가기
          </Link>
          <small>힌트 · {game.place || game.tip}</small>
        </div>
      </Dialog>
    );
  return (
    <Dialog close={close} label={title(card)}>
      <h2>{title(card)}</h2>
      <p>
        {region(game)} · {game.code} {game.name}에서 받았어요
      </p>
      <div className="rm-story">
        <Art name={title(card)} place={place ? game : undefined} size="lg" />
        <div>
          {place
            ? dest?.hint
            : game.code === "2-1"
              ? "겨울 시장에서 줄 서서 먹는 꿀호떡을 닮은 쿠션이에요."
              : region(game) + "에서 받은 " + game.item + "을 포포의 기지에 놓아 보세요."}
          <br />
          <br />팁 · {game.code === "2-1" ? "시장 노점은 현금이 편해요" : (dest?.tip ?? game.tip)}
        </div>
      </div>
      <div className="rm-buttons">
        {dest && (
          <Link to={href.place(dest.id)} className="v-btn soft">
            {place ? "장소 보기" : "같이 받은 장소"}
          </Link>
        )}
        <Link to={paths.customize} state={{ tab: 1, item: game.item }} className="v-btn">
          방에 놓기
        </Link>
      </div>
    </Dialog>
  );
}

function useCard() {
  const { cleared } = useGameStore();
  const nav = useNavigate();
  const [card, setCard] = useState<Card>();
  const open = (target: Card) => {
    const dest = findPlace(target.game);
    if (target.place && cleared(target.game.code) && dest) nav(href.place(dest.id));
    else setCard(target);
  };
  return { open, modal: card && <CardDialog card={card} close={() => setCard(undefined)} /> };
}

export function Collection() {
  const { cleared, completed } = useGameStore();
  const { open, modal } = useCard();
  const [filter, setFilter] = useState("전체");
  const { state: incoming } = useLocation();
  const [intro, setIntro] = useState(completed === 0 && !incoming?.welcomeTour);
  const regions = [...chapters, "보너스"];
  return (
    <div className="rm-page rm-collection">
      <h1>
        도감{" "}
        <small>
          {collected(cleared)} / {cardCount}
        </small>
      </h1>
      <Link className="rm-field" to={paths.search}>
        무엇을 찾고 있냥?
      </Link>
      <div className="rm-chips">
        {["전체", ...regions].map((label) => (
          <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
            {label}
          </button>
        ))}
      </div>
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
              {games
                .filter((g) => region(g) === label)
                .map((g) => (
                  <div key={g.code} className="rm-pair">
                    <p>
                      {g.code} {g.name}
                    </p>
                    {group
                      .filter((c) => c.game === g)
                      .map((c) => (
                        <button key={kind(c)} onClick={() => open(c)}>
                          <Art
                            name={title(c)}
                            place={c.place ? g : undefined}
                            locked={!cleared(g.code)}
                            size="lg"
                          />
                          <span>
                            <b>{cleared(g.code) ? title(c) : "???"}</b>
                            <small>{kind(c)}</small>
                          </span>
                        </button>
                      ))}
                  </div>
                ))}
            </section>
          );
        })}
      {intro && (
        <Dialog kind="intro" label="도감 안내" close={() => setIntro(false)}>
          <img src={asset("book.png")} alt="" />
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

let recent = ["망원동", "자물쇠", "한강"];
export function Search() {
  const { cleared } = useGameStore();
  const { open, modal } = useCard();
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState(recent);
  const term = query.trim();
  const results = cards.filter(
    (c) =>
      cleared(c.game.code) &&
      [title(c), region(c.game), kind(c), c.game.name].some((s) =>
        s.toLowerCase().includes(term.toLowerCase()),
      ),
  );
  const remember = () => {
    if (!term) return;
    recent = [term, ...recent.filter((q) => term !== q)].slice(0, 3);
    setHistory(recent);
  };
  return (
    <div className="rm-page rm-search">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          remember();
        }}
      >
        <Link to={paths.collection} replace aria-label="뒤로">
          ‹
        </Link>
        <input
          className="rm-field"
          type="search"
          autoFocus
          value={query}
          placeholder="무엇을 찾고 있냥?"
          aria-label="도감 검색"
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>
      <b>최근 찾은 것</b>
      <div className="rm-chips">
        {history.map((s) => (
          <button key={s} onClick={() => setQuery(s)}>
            {s}
          </button>
        ))}
      </div>
      {term &&
        results.map((c) => (
          <button
            key={title(c)}
            className="rm-result"
            onClick={() => {
              remember();
              open(c);
            }}
          >
            <Art name={title(c)} place={c.place ? c.game : undefined} size="sm" />
            <span>
              <b>{title(c)}</b>
              <small>
                {kind(c)} · {region(c.game)}
              </small>
            </span>
          </button>
        ))}
      {term && !results.length && (
        <>
          <div className="rm-empty">
            <img src={asset("search.png")} alt="" />
            <h2>찾는 카드가 없어요</h2>
            <p>
              아직 못 얻은 카드는 이름이 안 보여서
              <br />
              검색에도 나오지 않아요
            </p>
          </div>
          <Link className="v-btn" to={paths.collection} replace>
            전체 카드 보기
          </Link>
        </>
      )}
      {modal}
    </div>
  );
}
