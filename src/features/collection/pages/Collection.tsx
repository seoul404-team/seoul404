import { bookCopy } from "../data/copy";
import "../intro.scss";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { discoveryCopy } from "../../../shared/i18n/discovery";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { asset } from "../../../shared/assets/room";
import { useBack } from "../../../shared/navigation/useBack";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { chapters, gameTitle } from "../../games";
import { useGameStore, useLanguage } from "../../progress";
import { useCard } from "../hooks/useCard";
import { cardCount, cards, collected, isEarned, kind, placeOf, region, title } from "../model/cards";
import { Ticket } from "../ui/Ticket";
import { CardArt } from "../ui/CardArt";
import { achievements, categories, type Category } from "../model/achievements";
import { useUnreadAwards } from "../model/notifications";
import { Achievements } from "../ui/Achievements";

const kinds = ["물건", "장소"];
const filters = ["전체", ...chapters, ...kinds];

function Introduction({ close }: { close: () => void }) {
  const { t } = bookCopy(useLanguage());
  return (
    <Dialog kind="intro" label={t("intro")} close={close}>
      <div className="rm-intro-card" data-node-id="3188:13450">
        <img width="72" height="72" src={asset("book.webp")} alt="" />
        <h2 tabIndex={-1}>{t("welcome")}</h2>
        <ul>
          <li>{t("win")}</li>
          <li>{t("shadow")}</li>
          <li>{t("story")}</li>
        </ul>
        <button className="v-btn" aria-label={t("browse")} onClick={close}>{t("view")}</button>
      </div>
    </Dialog>
  );
}

export function Collection() {
  const { state, cleared, completed, stars, openAll } = useGameStore();
  const { t, local, lang, back: backLabel } = bookCopy(state.language);
  const { tr } = discoveryCopy(state.language);
  const { state: incoming } = useLocation();
  const navigate = useNavigate();
  const back = useBack(paths.exploration);
  const reward = cards.find((card) =>
    card.game.code === incoming?.code && card.place === incoming?.place && cleared(card.game.code),
  );
  const [tab, setTab] = useState<"cards" | "achievements">(incoming?.award ? "achievements" : "cards");
  const [category, setCategory] = useState<Category | "all">("all");
  const savedFilter = filters.find((label) => label === incoming?.filter);
  const filter = reward ? region(reward.game) : savedFilter ?? "전체";
  const select = (label: string) => navigate(paths.collection, { replace: true, state: { filter: label } });
  const intro = !completed && !savedFilter && !incoming?.welcomeTour && !incoming?.award;
  const activeFilter = useRef<HTMLButtonElement>(null);
  const { open, modal } = useCard(reward?.place === false ? reward : undefined);
  const focusedCard = useRef<HTMLButtonElement>(null);
  const awards = achievements({ best: state.best, highs: state.highs, plays: state.plays, feats: state.feats, cleared, stars, openAll }, state.language);
  const unread = useUnreadAwards();
  const showCards = tab === "cards" && !(incoming?.welcomeTour && incoming.achievements);
  const count = showCards ? collected(cleared) : awards.filter((award) => award.earned).length;
  useEffect(() => {
    activeFilter.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [filter, showCards, category]);
  useEffect(() => {
    // 알림에서 누른 업적을 가운데에 보여준다. 위의 필터 스크롤보다 나중에 실행해야 자리가 유지된다.
    const award = incoming?.award && document.getElementById("award-" + incoming.award);
    if (!award) return;
    award.scrollIntoView?.({ block: "center" });
    award.focus({ preventScroll: true });
  }, [incoming?.award]);
  useEffect(() => {
    if (!reward) return;
    focusedCard.current?.scrollIntoView?.({ block: "nearest" });
    if (reward.place) focusedCard.current?.focus({ preventScroll: true });
    // 보상 딥링크는 한 번 소비해 상세나 검색에서 돌아올 때 시트를 다시 열지 않는다.
    void navigate(paths.collection, { replace: true, state: { filter: region(reward.game) } });
  }, [navigate, reward]);

  return (
    <div lang={lang} className="rm-page rm-collection" data-node-id={showCards ? completed ? "3188:13524" : "3645:19926" : "3673:23342"}>
      <h1>
        <button aria-label={backLabel} className="rm-book-back" onClick={back}><LineIcon name="chevron-left" /></button>
        {showCards ? t("explore") : t("book")}
        <small>{count} / {showCards ? cardCount : awards.length}</small>
      </h1>
      <div className="rm-collection-tabs" role="group" aria-label={t("tabs")}>
        <button type="button" aria-pressed={showCards} onClick={() => setTab("cards")}>{t("cards")}</button>
        <button type="button" data-tour="achievements-tab" data-new={unread.size > 0 || undefined} aria-label={unread.size ? t("awards") + " NEW" : undefined} aria-pressed={!showCards} onClick={() => setTab("achievements")}>{t("awards")}</button>
      </div>
      {showCards ? (
        <>
          <HorizontalScroll as="nav" className="rm-chips" aria-label={t("filters")}>
            {filters.map((label) => (
              <button key={label} ref={filter === label ? activeFilter : undefined} aria-pressed={filter === label} onClick={() => select(label)}>
                {local(label)}
              </button>
            ))}
          </HorizontalScroll>
          {chapters.filter((label) => !chapters.includes(filter) || label === filter).map((label) => {
            const group = cards.filter((c) => region(c.game) === label && (!kinds.includes(filter) || kind(c) === filter));
            return (
              <section key={label}>
                <h2>
                  {local(label)}
                  <small>{t("cards")} {group.filter((c) => isEarned(c, cleared)).length} / {group.length}</small>
                </h2>
                <div className="rm-card-grid">
                  {group.map((c) => {
                    const earned = isEarned(c, cleared);
                    const name = c.spot ? tr(title(c)) : local(title(c));
                    // 한 게임으로 여러 장소가 열리므로 잠긴 숨은 명소는 힌트로 구분한다.
                    const hidden = c.spot ? tr(placeOf(c)?.hint ?? "") : gameTitle(c.game).replace(c.game.name, local(c.game.name));
                    return (
                      <button
                        key={c.spot ?? c.game.code + kind(c)}
                        data-tour={c === cards[0] ? "card-place" : c === cards[1] ? "card-item" : undefined}
                        ref={c === reward ? focusedCard : undefined}
                        onClick={() => open(c)}
                        aria-label={earned ? `${name} ${local(kind(c))} ${t("card")}` : `${hidden} ${local(kind(c))} ${t("card")} (${t("locked")})`}
                      >
                        <CardArt card={c} locked={!earned} />
                        <span>
                          <b>{earned ? name : "???"}</b>
                          <small>{local(kind(c))}</small>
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
      ) : (
        <>
          <HorizontalScroll as="nav" className="rm-chips" aria-label={t("awardFilters")}>
            {(["all", ...categories] as const).map(key => (
              <button key={key} ref={category === key ? activeFilter : undefined} aria-pressed={category === key} onClick={() => setCategory(key)}>
                {key === "all" ? local("전체") : t(key)}
              </button>
            ))}
          </HorizontalScroll>
          {categories.filter(key => category === "all" || key === category).map(key => {
            const group = awards.filter(award => award.category === key);
            return (
              <section key={key}>
                <h2>
                  {t(key)}
                  <small>{t("awards")} {group.filter(award => award.earned).length} / {group.length}</small>
                </h2>
                <Achievements items={group} unread={unread} label={t(key)} />
              </section>
            );
          })}
        </>
      )}
      {intro && <Introduction close={() => select("전체")} />}
      {modal}
    </div>
  );
}
