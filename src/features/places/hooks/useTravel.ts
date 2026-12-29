import { useMemo } from "react";
import { useBack } from "../../../shared/navigation/useBack";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore, type SaveGroup } from "../../progress";
import { usePlaces, type Place } from "../data/catalog";
import { byId, countOpenPlaces, isPlaceOpen } from "../model/place";

const defaultGroups: SaveGroup[] = [
  { id: "wish", name: "가고 싶은 곳", shape: "paw", memo: "" },
  { id: "food", name: "맛집", shape: "fish", memo: "" },
  { id: "rest", name: "쉬어 갈 곳", shape: "yarn", memo: "" },
];

export function useTravel({ refresh = true } = {}) {
  usePlaces({ refresh });
  const { state, update, cleared } = useGameStore();
  const back = useBack(paths.discover);
  const savedIds = useMemo(() => new Set(state.saved), [state.saved]);
  const saved = (id: string) => {
    if (!savedIds.has(id)) return false;
    const place = byId(id);
    return !!place && isPlaceOpen(place, cleared);
  };
  const groups = [...defaultGroups, ...(state.saveGroups ?? [])];
  const groupById = (id?: string) => groups.find(g => g.id === id) ?? defaultGroups[0];
  const groupFor = (id: string) => groupById(state.savedIn?.[id]);
  const restoreSave = (id: string, previousGroupId?: string) => saveIn(id, groupById(previousGroupId));
  function saveIn(id: string, group?: SaveGroup) {
    update(latest => {
      const rest = latest.saved.filter(key => key !== id);
      const savedIn = { ...latest.savedIn };
      if (group) savedIn[id] = group.id;
      else delete savedIn[id];
      const known = group && [...defaultGroups, ...(latest.saveGroups ?? [])].some(g => g.id === group.id);
      return {
        saved: group ? [...rest, id] : rest,
        savedIn,
        ...(group && !known ? { saveGroups: [...(latest.saveGroups ?? []), group] } : {}),
      };
    });
  }
  const isOpen = (p: Place) => isPlaceOpen(p, cleared);
  const locked = (p: Place) => !isOpen(p);
  const countOpen = (list: readonly Place[]) => countOpenPlaces(list, cleared);
  return { groups, groupFor, saveIn, restoreSave, saved, locked, isOpen, countOpen, back };
}
