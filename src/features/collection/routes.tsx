import { deferred } from "../../shared/navigation/screen";

export const collectionRoutes = [
  deferred("collection", async () => {
    const { Collection } = await import("./pages/Collection");
    return <Collection />;
  }),
];
