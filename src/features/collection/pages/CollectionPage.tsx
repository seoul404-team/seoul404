import { Link, useLoaderData } from "react-router";
import { Page } from "../../../shared/ui/Page";
import { paths } from "../../../shared/navigation/paths";
import type { Card } from "../api/cards";
import { CardList } from "../ui/CardList";
export function CollectionPage() {
  const cards = useLoaderData<Card[]>();
  return (
    <Page title="도감">
      <Link to={paths.search}>카드 검색</Link>
      {cards.length ? (
        <CardList cards={cards} />
      ) : (
        <Link to={paths.exploration}>첫 카드 찾으러 가기</Link>
      )}
    </Page>
  );
}
