import { deferred } from "../../shared/navigation/screen";

export const endingRoutes = [
  deferred("ending", () => import("./pages/Ending").then(({ Ending }) => <Ending />)),
  deferred("recap", () => import("./pages/Recap").then(({ Recap }) => <Recap />)),
  deferred("share", () => import("./pages/Share").then(({ Share }) => <Share />)),
];
