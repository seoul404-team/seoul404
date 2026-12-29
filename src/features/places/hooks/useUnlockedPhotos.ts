import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { isPlaceOpen } from "../model/place";
import type { GameCode } from "../../games";
import { usePlaces } from "../data/catalog";
import { prepareGallery, prepareUnlockedGalleryPaths } from "../data/galleryImages";
import { canPrefetch } from "../data/photoIntent";
import { getPlacePhoto } from "../data/photos";

// 잠긴 사진은 공개 묶음에 넣지 않고 보상 획득 시점부터 준비한다.
export function useUnlockedPhotos(cleared: (code: GameCode, minimum?: number) => boolean, hasProgress: boolean) {
  const { pathname } = useLocation();
  const onboarding = pathname === "/" || pathname === paths.onboarding;
  const unlocked = usePlaces({ refresh: !onboarding && hasProgress }).filter((place) => place.game && isPlaceOpen(place, cleared)).map((p) => p.id).join(",");
  const previous = useRef(unlocked);
  useEffect(() => {
    const known = new Set(previous.current.split(","));
    previous.current = unlocked;
    if (onboarding || !unlocked || !canPrefetch()) return;
    let stopped = false;
    const ids = unlocked.split(",");
    prepareUnlockedGalleryPaths(ids);
    const queue = ids.filter(id => !known.has(id)).reverse().values();
    async function worker() {
      for (const id of queue) {
        if (stopped) return;
        await Promise.all([getPlacePhoto(id), prepareGallery(id)]);
      }
    }
    void worker();
    void worker();
    return () => { stopped = true; };
  }, [onboarding, unlocked]);
}
