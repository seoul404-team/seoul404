import { deferred } from "../../shared/navigation/screen";

export const baseRoutes = [
  deferred("base", async () => {
    const { Base } = await import("./pages/Base");
    return <Base />;
  }),
  deferred("customize", async () => {
    const { Customize } = await import("./pages/Customize");
    return <Customize />;
  }),
  deferred("recovery", async () => {
    const { Recovery } = await import("./pages/Recovery");
    return <Recovery />;
  }),
  deferred("tripDates", async () => {
    const { TripDates } = await import("./pages/TripDates");
    return <TripDates />;
  }),
];
