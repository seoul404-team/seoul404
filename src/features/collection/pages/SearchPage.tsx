import { useState } from "react";
import { useLoaderData } from "react-router";
import { Page } from "../../../shared/ui/Page";
import { paths } from "../../../shared/navigation/paths";
import type { Card } from "../api/cards";
import { filterCards } from "../model/filterCards";
import { CardList } from "../ui/CardList";
export function SearchPage() {
  const cards = useLoaderData<Card[]>();
  const [term, setTerm] = useState("");
  const matches = filterCards(cards, term);
  return (
    <Page title="카드 검색" back={paths.collection}>
      <label>
        카드 이름
        <input
          type="search"
          placeholder="예시 · 호떡"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </label>
      {matches.length ? (
        <CardList cards={matches} />
      ) : (
        <p role="status">찾는 카드가 없어요.</p>
      )}
    </Page>
  );
}
