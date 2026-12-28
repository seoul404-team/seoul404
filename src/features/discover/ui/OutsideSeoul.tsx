import { useEffect, useEffectEvent } from "react";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import "./mapCard.scss";

export function OutsideSeoul({ close }: { close: () => void }) {
  const { tr } = useDiscoveryCopy();
  const dismiss = useEffectEvent(close);
  useEffect(() => {
    const timer = setTimeout(() => dismiss(), 4000);
    return () => clearTimeout(timer);
  }, []);
  return <div className="sm-toast" role="status" data-detail="false" data-reveal="false">
    <strong>{tr("서울 외 지역입니다")}</strong>
  </div>;
}
