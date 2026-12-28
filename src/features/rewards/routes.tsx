import { deferred } from "../../shared/navigation/screen";

export const rewardsRoutes = [
  deferred("cards", () => import("./pages/Rewards").then(({ Rewards }) => <Rewards />)),
  deferred("chapterClear", () => import("./pages/ChapterClear").then(({ ChapterClear }) => <ChapterClear />)),
  deferred("comic", () => import("./pages/Comic").then(({ Comic }) => <Comic />)),
];
