import { deferred } from "../../shared/navigation/screen";

export const collectionRoutes = [
  deferred("collection", async () => {
    const { Collection } = await import("./pages/Collection");
    return <Collection />;
  }),
  deferred("search", async () => {
    const { Search } = await import("./pages/Search");
    return <Search />;
  }),
];
