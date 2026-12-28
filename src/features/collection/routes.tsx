import { deferred } from "../../shared/navigation/screen";

export const collectionRoutes = [
  deferred("collection", () => import("./pages/Collection").then(({ Collection }) => <Collection />)),
];
