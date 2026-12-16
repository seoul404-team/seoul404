import type { LoaderFunctionArgs } from "react-router";
import { required, type Screen } from "../../shared/navigation/screen";
import type { CatalogApi } from "./api/catalog";
import {
  DiscoverPage,
  AreaPage,
  PlaceListPage,
  GuideListPage,
  GuidePage,
} from "./pages/DiscoverPages";
export function discoverRoutes(api: CatalogApi): Screen[] {
  const list = ({ request }: LoaderFunctionArgs) => api.catalog(request.signal);
  return [
    { id: "discover", Component: DiscoverPage, loader: list },
    {
      id: "district",
      Component: AreaPage,
      loader: async (a) =>
        required(
          (await list(a)).districts.find((x) => x.id === a.params.districtId),
        ),
    },
    {
      id: "course",
      Component: AreaPage,
      loader: async (a) =>
        required(
          (await list(a)).courses.find((x) => x.id === a.params.courseId),
        ),
    },
    { id: "placeList", Component: PlaceListPage, loader: list },
    { id: "guides", Component: GuideListPage, loader: list },
    {
      id: "guide",
      Component: GuidePage,
      loader: async (a) =>
        required((await list(a)).guides.find((x) => x.id === a.params.guideId)),
    },
  ];
}
