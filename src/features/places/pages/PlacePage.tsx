import { Link, useLoaderData } from "react-router";
import { paths, href } from "../../../shared/navigation/paths";
import { mapState } from "../../../shared/navigation/state";
import { Page } from "../../../shared/ui/Page";
import type { Place } from "../api/place";
export function PlacePage() {
  const p = useLoaderData<Place>();
  if (p.kind === "locked")
    return (
      <Page title="숨은 명소" back={paths.discover}>
        <p>{p.hint}</p>
        <Link to={href.tutorial(p.gameId)}>게임으로 열기</Link>
      </Page>
    );
  return (
    <Page title={p.name} back={paths.discover}>
      <p>{p.description}</p>
      <Link to={paths.discover} state={mapState("place", p.id)}>
        지도에서 보기
      </Link>
    </Page>
  );
}
