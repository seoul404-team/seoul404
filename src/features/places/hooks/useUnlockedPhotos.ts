import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { isPlaceOpen } from "../model/place";
import type { GameCode } from "../../games";
import { usePlaces } from "../data/catalog";
import { canPrefetch } from "../data/photoIntent";
import { getPlacePhoto } from "../data/photos";

// 잠긴 사진은 공개 묶음에 넣지 않고 보상 획득 시점부터 준비한다.
export function useUnlockedPhotos(cleared: (code: GameCode, minimum?: number) => boolean) {
  const { pathname } = useLocation();
  const onboarding = pathname === "/" || pathname === paths.onboarding;
  const unlocked = usePlaces().filter((place) => place.game && isPlaceOpen(place, cleared)).map((p) => p.id).join(",");
  const previous = useRef(unlocked);
  useEffect(() => {
    const known = new Set(previous.current.split(","));
    previous.current = unlocked;
    if (onboarding || !unlocked || !canPrefetch()) return;
    let stopped = false;
    const queue = unlocked.split(",").filter(id => !known.has(id)).reverse().values();
    async function worker() {
      for (const id of queue) {
        if (stopped) return;
        await getPlacePhoto(id);
      }
    }
    void worker();
    void worker();
    return () => { stopped = true; };
  }, [onboarding, unlocked]);
}
