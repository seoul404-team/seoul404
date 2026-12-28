import { matchPath, Navigate, useLocation } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";

// 복귀 주소는 탭별 방문 기록으로만 전달하고 앱에 등록된 경로만 허용한다.
export function destination(target: unknown) {
  if (typeof target !== "string" || target.includes("\\")) return paths.discover;
  const [pathname] = target.split("#");
  if (pathname.includes("?")) return paths.discover;
  return Object.values(paths).some(path => path !== paths.onboarding && matchPath(path, pathname))
    ? target
    : paths.discover;
}

// 기존 V8 저장 데이터에는 welcomeStep이 없으므로 승차권과 완료 여부를 먼저 봅니다.
export function Entry() {
  const {
    state: { onboarded, gift, welcomeStep },
  } = useGameStore();
  const target = useLocation().state?.welcomeReturn;
  if (onboarded) return <Navigate to={destination(target)} replace />;
  if (!gift) return <Navigate to={paths.onboarding} replace />;
  const page = welcomeStep === "collection" ? "my" :
    welcomeStep === "base" || welcomeStep === "guides" || welcomeStep === "my" ? welcomeStep : "discover";
  return <Navigate to={paths[page]} state={{ welcomeTour: true, welcomeReturn: target }} replace />;
}
