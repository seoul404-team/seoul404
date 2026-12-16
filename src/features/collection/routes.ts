import type { LoaderFunctionArgs } from "react-router";
import type { Screen } from "../../shared/navigation/screen";
import { CollectionPage } from "./pages/CollectionPage";
import { SearchPage } from "./pages/SearchPage";
import type { CardsApi } from "./api/cards";
export function collectionRoutes(api: CardsApi): Screen[] {
  const load = ({ request }: LoaderFunctionArgs) => api.cards(request.signal);
  return [
    { id: "collection", Component: CollectionPage, loader: load },
    { id: "search", Component: SearchPage, loader: load },
  ];
}
