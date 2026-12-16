import { replace } from "react-router";
import { paths } from "../../shared/navigation/paths";
import type { Screen } from "../../shared/navigation/screen";
import type { SessionApi } from "./api/session";
import { OnboardingPage } from "./pages/OnboardingPage";
export function onboardingRoutes(session: SessionApi): Screen[] {
  return [
    {
      id: "onboarding",
      Component: OnboardingPage,
      action: async ({ request }) => {
        const data = await request.formData();
        const landing =
          data.get("dates") === "saved" ? paths.discover : paths.base;
        await session.complete(landing, request.signal);
        return replace(landing);
      },
    },
  ];
}
