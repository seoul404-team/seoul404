import { deferred } from "../../shared/navigation/screen";

export const rewardsRoutes = [
  deferred("cards", async () => {
    const { Rewards } = await import("./pages/Rewards");
    return <Rewards />;
  }),
  deferred("chapterClear", async () => {
    const { ChapterClear } = await import("./pages/ChapterClear");
    return <ChapterClear />;
  }),
  deferred("comic", async () => {
    const { Comic } = await import("./pages/Comic");
    return <Comic />;
  }),
];
