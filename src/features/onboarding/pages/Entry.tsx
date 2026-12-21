import { Navigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";

// 기존 V8 저장 데이터에는 welcomeStep이 없으므로 승차권과 완료 여부를 먼저 봅니다.
export function Entry() {
  const {
    state: { onboarded, gift, welcomeStep },
  } = useGameStore();
  if (onboarded) return <Navigate to={paths.discover} replace />;
  if (!gift) return <Navigate to={paths.onboarding} replace />;
  const page = welcomeStep === "base" || welcomeStep === "collection" ? welcomeStep : "discover";
  return <Navigate to={paths[page]} state={{ welcomeTour: true }} replace />;
}
