import { useEffect, useSyncExternalStore } from "react";
import { translateDirections, translatePrice } from "../../../shared/i18n/placeInfo";
import { useGameStore } from "../../progress";
import type { Place } from "../data/catalog";
import { loadProse, proseFor, proseIndex, subscribeProse, translateProse } from "../data/placeProse";

export const proseLang = (text: string) => /[가-힣]/.test(text) ? "ko" : undefined;

export function usePlaceProse(place?: Place) {
  const { language } = useGameStore().state;
  const prose = useSyncExternalStore(subscribeProse, () => proseFor(language));
  useEffect(() => { void loadProse(language); }, [language]);

  const index = proseIndex(language);
  const text = (field: "reason" | "tip") => {
    const value = place?.[field];
    if (!place || !value || index < 0 || prose === "failed") return value;
    // 받는 동안 한국어가 잠깐 보였다 바뀌지 않게 비워 둔다.
    return prose ? translateProse(prose, place.id, field, value) : "";
  };
  return {
    reason: text("reason"),
    tip: text("tip"),
    directions: index < 0 || !place ? place?.directions : translateDirections(place.directions, index as 0 | 1 | 2),
    price: index < 0 || !place?.price ? place?.price : translatePrice(place.price, index as 0 | 1 | 2),
  };
}
