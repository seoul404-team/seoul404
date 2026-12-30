import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { MapToast } from "./MapToast";

export function OutsideSeoul({ close }: { close: () => void }) {
  const { tr } = useDiscoveryCopy();
  return <MapToast close={close}><strong>{tr("서울 외 지역입니다")}</strong></MapToast>;
}
