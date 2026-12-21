import { screen } from "../../shared/navigation/screen";
import { Collection } from "./pages/Collection";
import { Search } from "./pages/Search";

export const collectionRoutes = [
  screen("collection", <Collection />),
  screen("search", <Search />),
];
