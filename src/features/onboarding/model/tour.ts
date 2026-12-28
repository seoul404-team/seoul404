import { tabs } from "../../../shared/navigation/paths";

export const tourPages = tabs.map(({ page }) => page);
export type TourPage = (typeof tourPages)[number];
export type TourCopy = Record<TourPage, string>;
