import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate, useNavigationType, useParams } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { byId, District, useTravel } from "../../places";

export function DistrictPage() {
  const { districtId } = useParams();
  const { state, key } = useLocation();
  const action = useNavigationType();
  const navigate = useNavigate();
  const { locked } = useTravel();
  const pin = byId(state?.lockedPin);
  const fromPin = !!pin?.game && pin.area === districtId;
  const openId = fromPin && locked(pin) ? pin.id : undefined;
  const opened = useRef<string | undefined>(undefined);

  // 지도에서 처음 들어올 때만 동네 위에 카드를 쌓는다. 뒤로/앞으로 이동은 기록 그대로 둔다.
  useLayoutEffect(() => {
    if (!openId || action !== "PUSH" || opened.current === key) return;
    opened.current = key;
    void navigate(href.place(openId), { state: { districtKey: key, fromPin: true } });
  }, [openId, action, navigate, key]);

  return <District area={districtId ?? ""} fromPin={fromPin} />;
}
