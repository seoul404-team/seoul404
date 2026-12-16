import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { createSeoulRouter } from "./app/router";
import { createDemoServices } from "./demo/services";
import "./app/app.scss";
// 배포용 구현에서는 이 한 곳에서 실제 서비스로 전환합니다.
const router = createSeoulRouter(createDemoServices(window.sessionStorage));
createRoot(document.getElementById("root")!).render(
  <RouterProvider router={router} />,
);
