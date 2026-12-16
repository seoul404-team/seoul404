import type { Screen } from "../../shared/navigation/screen";
import { BasePage, TripDatesPage, RecoveryPage } from "./pages/BasePages";
import { CustomizePage } from "./pages/CustomizePage";
export const baseRoutes: Screen[] = [
  { id: "base", Component: BasePage },
  { id: "tripDates", Component: TripDatesPage },
  { id: "customize", Component: CustomizePage },
  { id: "recovery", Component: RecoveryPage },
];
