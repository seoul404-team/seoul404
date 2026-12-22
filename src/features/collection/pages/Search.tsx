import { useState } from "react";
import { Link } from "react-router";
import { useBack } from "../../../shared/navigation/useBack";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { asset } from "../../../shared/assets/room";
import { paths } from "../../../shared/navigation/paths";
import { Ticket } from "../ui/Ticket";
import { welcomeCopy } from "../../onboarding";
import { useGameStore } from "../../progress";
import { useCard } from "../hooks/useCard";
import { cards, kind, region, title } from "../model/cards";
import { CardArt } from "../ui/CardArt";

export function Search() {
  const { state, cleared, update } = useGameStore();
  const { open, modal } = useCard();
  const back = useBack(paths.collection);
  const [query, setQuery] = useState("");
  const history = state.recentSearches ?? [];
  const term = query.trim();
  const ticket =
    state.gift &&
    ["서울행 승차권", "포포의 첫 선물", welcomeCopy(state.language).ticket].some((s) =>
      s.toLowerCase().includes(term.toLowerCase()),
    );
  const results = cards.filter(
    (c) =>
      cleared(c.game.code) &&
      [title(c), region(c.game), kind(c), c.game.name].some((s) =>
        s.toLowerCase().includes(term.toLowerCase()),
      ),
  );
  const remember = () => {
    if (!term) return;
    update({ recentSearches: [term, ...history.filter((q) => term !== q)].slice(0, 3) });
  };
  const empty = !!term && !ticket && !results.length;
  return (
    <div className="rm-page rm-search" data-node-id={empty ? "3188:14931" : "3188:13613"}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          remember();
        }}
      >
        <button type="button" onClick={back} aria-label="뒤로">
          <LineIcon name="chevron-right" />
        </button>
        <input
          className="rm-field"
          type="search"
          maxLength={60}
          autoFocus
          value={query}
          placeholder="무엇을 찾고 있냥?"
          aria-label="도감 검색"
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>
      {history.length > 0 && (
        <>
          <div className="rm-recent">
            <b>최근 찾은 것</b>
            <button onClick={() => update({ recentSearches: [] })}>기록 지우기</button>
          </div>
          <HorizontalScroll className="rm-chips">
            {history.map((s) => (
              <button key={s} onClick={() => setQuery(s)}>
                {s}
              </button>
            ))}
          </HorizontalScroll>
        </>
      )}
      {term && ticket && <Ticket onOpen={remember} />}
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
            <CardArt card={c} small />
            <span>
              <b>{title(c)}</b>
              <small>
                {kind(c)} · {region(c.game)}
              </small>
            </span>
          </button>
        ))}
      {empty && (
        <>
          <div className="rm-empty">
            <img src={asset("search.webp")} width="125" height="100" alt="" />
            <h2>찾는 카드가 없어요</h2>
            <p>
              아직 못 얻은 카드는 이름이 안 보여서
              <br />
              검색에도 나오지 않아요
            </p>
          </div>
          <Link className="v-btn" to={paths.collection} state={{ filter: "전체" }} replace>
            전체 카드 보기
          </Link>
        </>
      )}
      {modal}
    </div>
  );
}
