import { required, type Screen } from "../../shared/navigation/screen";
import type { PlaceApi } from "./api/place";
import { PlacePage } from "./pages/PlacePage";
export function placeRoutes(api: PlaceApi): Screen[] {
  return [
    {
      id: "place",
      Component: PlacePage,
      loader: async ({ params, request }) =>
        required(await api.getPlace(params.placeId!, request.signal)),
    },
  ];
}
