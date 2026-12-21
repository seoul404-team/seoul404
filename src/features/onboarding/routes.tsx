import { screen } from "../../shared/navigation/screen";
import { Onboarding } from "./pages/Onboarding";
import { Entry } from "./pages/Entry";

export const onboardingRoutes = [
  { index: true as const, Component: Entry },
  screen("onboarding", <Onboarding />),
  screen("intro", <Onboarding replay />),
];
