import { deferred, screen } from "../../shared/navigation/screen";
import { Base } from "./pages/Base";

export const baseRoutes = [
  // 배포 전부터 열린 탭에서도 기지 진입 시 이전 버전의 화면 파일을 요청하지 않는다.
  screen("base", <Base />),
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
