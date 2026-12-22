import { useBack } from "../../../shared/navigation/useBack";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore } from "../../progress";
import { usePlaces, type Place } from "../data/catalog";
import { countOpenPlaces, isPlaceOpen } from "../model/place";

export function useTravel() {
  usePlaces();
  const { state, update, cleared } = useGameStore();
  const back = useBack(paths.discover);
  const saved = (id: string) => state.saved.includes(id);
  const toggle = (id: string) =>
    update({
      saved: saved(id) ? state.saved.filter((key) => key !== id) : [...state.saved, id],
    });
  const isOpen = (p: Place) => isPlaceOpen(p, cleared);
  const locked = (p: Place) => !isOpen(p);
  const countOpen = (list: readonly Place[]) => countOpenPlaces(list, cleared);
  return { saved, toggle, locked, isOpen, countOpen, back };
}
