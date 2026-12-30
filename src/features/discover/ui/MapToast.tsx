import { useEffect, useEffectEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import "./mapToast.scss";

// 시트나 카드 안에 두면 끌기용 transform 때문에 그 상자를 기준으로 떠서 위치가 어긋난다. 앱 틀에 직접 붙인다.
export function MapToast({ children, reveal = false, close }: { children: ReactNode; reveal?: boolean; close: () => void }) {
  const dismiss = useEffectEvent(close);
  useEffect(() => {
    const timer = setTimeout(() => dismiss(), 4000);
    return () => clearTimeout(timer);
  }, []);
  return createPortal(
    <div className="sm-toast" role="status" data-reveal={reveal}>{children}</div>,
    document.querySelector(".app-shell") ?? document.body,
  );
}
