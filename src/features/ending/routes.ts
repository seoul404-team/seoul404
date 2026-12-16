import { replace, type LoaderFunctionArgs } from "react-router";
import { paths } from "../../shared/navigation/paths";
import type { Screen } from "../../shared/navigation/screen";
import { EndingPage, RecapPage, SharePage } from "./pages/EndingPages";
export interface EndingApi {
  endingOpen(signal: AbortSignal): Promise<boolean>;
}
export function endingRoutes(api: EndingApi): Screen[] {
  const gate = async ({ request }: LoaderFunctionArgs) =>
    (await api.endingOpen(request.signal)) ? null : replace(paths.recovery);
  return [
    { id: "ending", Component: EndingPage, loader: gate },
    { id: "recap", Component: RecapPage, loader: gate },
    { id: "share", Component: SharePage, loader: gate },
  ];
}
