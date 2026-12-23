import { deferred } from "../../shared/navigation/screen";

export const endingRoutes = [
  deferred("ending", async () => {
    const { Ending } = await import("./pages/Ending");
    return <Ending />;
  }),
  deferred("recap", async () => {
    const { Recap } = await import("./pages/Recap");
    return <Recap />;
  }),
  deferred("share", async () => {
    const { Share } = await import("./pages/Share");
    return <Share />;
  }),
];
