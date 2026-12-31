import { useState } from "react";
import { SaveIcon, useTravel } from "../../places";
import { mapIcon } from "../ui/mapArt";
import { MapToast } from "../ui/MapToast";
import { SaveGroups } from "../ui/SaveGroups";
import { useDiscoveryCopy } from "./useDiscoveryCopy";

// 저장할 그룹 고르기와 결과 토스트. 카드와 추천 시트가 함께 쓴다.
export function useSaving(reveal = false) {
  const { tr, fill } = useDiscoveryCopy();
  const { saved, groupFor } = useTravel();
  const [placeId, setPlaceId] = useState<string>();
  const [toast, setToast] = useState<{ message: string; placeId?: string; id: number }>();
  const say = (message: string, placeId?: string) => setToast({ message, placeId, id: Date.now() });
  function save(id: string) {
    setToast(undefined);
    setPlaceId(id);
  }
  const kept = toast?.placeId !== undefined && saved(toast.placeId) ? toast.placeId : undefined;
  const view = <>
    {placeId && <SaveGroups placeId={placeId} close={() => setPlaceId(undefined)} done={groups => {
      setPlaceId(undefined);
      if (groups.length) say(groups.length > 1 ? fill("{}개 그룹에 찜했다냥!", groups.length) : tr(groups[0].name) + tr("에 찜했다냥!"), placeId);
      else say(tr("저장을 취소했어요"));
    }} />}
    {toast && !placeId && <MapToast key={toast.id} reveal={reveal} close={() => setToast(undefined)}>
      {kept && <SaveIcon saved art={mapIcon(groupFor(kept).shape)} />}
      <strong>{toast.message}</strong>
      {kept && <button aria-haspopup="dialog" onClick={() => save(kept)}>{tr("그룹 바꾸기")}</button>}
    </MapToast>}
  </>;
  return { save, say, saving: !!placeId, view };
}
