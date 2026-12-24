import { bookCopy } from "../data/copy";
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
  const { t, local, lang, back: backLabel } = bookCopy(state.language);
  const { open, modal } = useCard();
  const back = useBack(paths.collection);
  const [query, setQuery] = useState("");
  const history = state.recentSearches ?? [];
  const term = query.trim();
  const ticket =
    state.gift &&
    ["서울행 승차권", "포포의 첫 선물", t("gift"), welcomeCopy(state.language).ticket].some((s) =>
      s.toLowerCase().includes(term.toLowerCase()),
    );
  const results = cards.filter(
    (c) =>
      cleared(c.game.code) &&
      [title(c), region(c.game), kind(c), c.game.name].flatMap((id) => [id, local(id)]).some((s) =>
        s.toLowerCase().includes(term.toLowerCase()),
      ),
  );
  const remember = () => {
    if (!term) return;
    update({ recentSearches: [term, ...history.filter((q) => term !== q)].slice(0, 3) });
  };
  const empty = !!term && !ticket && !results.length;
  return (
    <div lang={lang} className="rm-page rm-search" data-node-id={empty ? "3188:14931" : "3188:13613"}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          remember();
        }}
      >
        <button type="button" onClick={back} aria-label={backLabel}>
          <LineIcon name="chevron-right" />
        </button>
        <input
          className="rm-field"
          type="search"
          maxLength={60}
          autoFocus
          value={query}
          placeholder={t("prompt")}
          aria-label={t("search")}
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>
      {history.length > 0 && (
        <>
          <div className="rm-recent">
            <b>{t("recent")}</b>
            <button onClick={() => update({ recentSearches: [] })}>{t("clear")}</button>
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
              <b>{local(title(c))}</b>
              <small>
                {local(kind(c))} · {local(region(c.game))}
              </small>
            </span>
          </button>
        ))}
      {empty && (
        <>
          <div className="rm-empty">
            <img src={asset("search.webp")} width="125" height="100" alt="" />
            <h2>{t("empty")}</h2>
            <p>
              {t("missing")}
              <br />
              {t("missing2")}
            </p>
          </div>
          <Link className="v-btn" to={paths.collection} state={{ filter: "전체" }} replace>
            {t("allCards")}
          </Link>
        </>
      )}
      {modal}
    </div>
  );
}
