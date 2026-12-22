import { useLocation, useNavigate } from "react-router";

// 앱에서 이동한 경우에는 원래 히스토리 항목의 필터와 시트 상태까지 되돌린다.
export function useBack(fallback: string) {
  const navigate = useNavigate();
  const location = useLocation();
  const index = window.history.state?.idx;
  return () => {
    const canReturn = typeof index === "number" ? index > 0 : location.key !== "default";
    if (canReturn) navigate(-1);
    else navigate(fallback, { replace: true });
  };
}
