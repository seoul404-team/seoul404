import { Navigate } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { deferred, screen } from "../../shared/navigation/screen";

export const endingRoutes = [
  deferred("ending", () => import("./pages/Ending").then(({ Ending }) => <Ending />)),
  deferred("recap", () => import("./pages/Recap").then(({ Recap }) => <Recap />)),
  // 예전 공유 화면 주소. 리캡의 마지막 장으로 연다.
  screen("share", <Navigate replace to={paths.recap} state={{ card: "photos" }} />),
];
