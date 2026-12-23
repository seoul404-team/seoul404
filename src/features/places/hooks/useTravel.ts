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

export function useTravel() {
  usePlaces();
  const { state, update, cleared } = useGameStore();
  const back = useBack(paths.discover);
  const saved = (id: string) => {
    const place = byId(id);
    return !!place && state.saved.includes(id) && isPlaceOpen(place, cleared);
  };
  const groups = [...defaultGroups, ...(state.saveGroups ?? [])];
  const groupFor = (id: string) => groups.find(g => g.id === state.savedIn?.[id]) ?? defaultGroups[0];
  function saveIn(id: string, group?: SaveGroup) {
    const rest = state.saved.filter(key => key !== id);
    const savedIn = { ...state.savedIn };
    if (group) savedIn[id] = group.id;
    else delete savedIn[id];
    update({
      saved: group ? [...rest, id] : rest,
      savedIn,
      ...(group && !groups.some(g => g.id === group.id)
        ? { saveGroups: [...(state.saveGroups ?? []), group] } : {}),
    });
  }
  const toggle = (id: string) => saveIn(id, saved(id) ? undefined : defaultGroups[0]);
  const isOpen = (p: Place) => isPlaceOpen(p, cleared);
  const locked = (p: Place) => !isOpen(p);
  const countOpen = (list: readonly Place[]) => countOpenPlaces(list, cleared);
  return { groups, groupFor, saveIn, saved, toggle, locked, isOpen, countOpen, back };
}
