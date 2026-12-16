import type { SessionApi } from "../features/onboarding/api/session";
import type { CatalogApi } from "../features/discover/api/catalog";
import type { PlaceApi } from "../features/places/api/place";
import type { ExplorationApi } from "../features/explore/api/exploration";
import type { GamesApi } from "../features/games/api/games";
import type { CardsApi } from "../features/collection/api/cards";
import type { EndingApi } from "../features/ending/routes";
export type Services = {
  session: SessionApi;
  discover: CatalogApi;
  places: PlaceApi;
  explore: ExplorationApi;
  games: GamesApi;
  collection: CardsApi;
  ending: EndingApi;
};
