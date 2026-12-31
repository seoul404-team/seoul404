import { useMemo } from "react";
import { useBack } from "../../../shared/navigation/useBack";
import { paths } from "../../../shared/navigation/paths";
import { useGameStore, type SaveGroup, type State } from "../../progress";
import { usePlaces, type Place } from "../data/catalog";
import { byId, countOpenPlaces, isPlaceOpen } from "../model/place";

const defaultGroups: SaveGroup[] = [
  { id: "wish", name: "가고 싶은 곳", shape: "paw", memo: "" },
  { id: "food", name: "맛집", shape: "fish", memo: "" },
  { id: "rest", name: "쉬어 갈 곳", shape: "cat", memo: "" },
];

function groupList({ saveGroups: custom = [], removedGroups }: State) {
  return [
    ...defaultGroups.filter(g => !removedGroups?.includes(g.id)).map(g => custom.find(own => own.id === g.id) ?? g),
    ...custom.filter(own => !defaultGroups.some(g => g.id === own.id)),
  ];
}

// 그룹 정보가 없거나 그 그룹이 사라진 저장은 남아 있는 첫 그룹에 넣는다.
function groupsIn(state: State, groups: SaveGroup[], id: string) {
  const ids = [state.savedIn?.[id], ...(state.savedAlso?.[id] ?? [])];
  const list = groups.filter(g => ids.includes(g.id));
  return list.length ? list : groups.slice(0, 1);
}

function putIn({ savedIn, savedAlso }: Pick<State, "savedIn" | "savedAlso">, id: string, [first, ...rest]: string[]) {
  const main = { ...savedIn }, also = { ...savedAlso };
  delete main[id];
  delete also[id];
  if (first) main[id] = first;
  if (rest.length) also[id] = rest;
  return { savedIn: main, savedAlso: also };
}

export function useTravel({ refresh = true } = {}) {
  usePlaces({ refresh });
  const { state, update, opened } = useGameStore();
  const back = useBack(paths.discover);
  const savedIds = useMemo(() => new Set(state.saved), [state.saved]);
  const saved = (id: string) => {
    if (!savedIds.has(id)) return false;
    const place = byId(id);
    return !!place && isPlaceOpen(place, opened);
  };
  const groups = groupList(state);
  // 여러 그룹에 저장한 곳은 목록 순서로 앞선 그룹이 핀과 버튼의 모양이 된다.
  const groupsFor = (id: string) => groupsIn(state, groups, id);
  const groupFor = (id: string) => groupsFor(id)[0];
  // 그룹을 하나도 넘기지 않으면 저장을 취소한다.
  function saveIn(id: string, ids: string[]) {
    update(latest => {
      const rest = latest.saved.filter(key => key !== id);
      return { saved: ids.length ? [...rest, id] : rest, ...putIn(latest, id, ids) };
    });
  }
  function keepGroup(group: SaveGroup) {
    update(latest => {
      const own = latest.saveGroups ?? [];
      return { saveGroups: own.some(g => g.id === group.id) ? own.map(g => g.id === group.id ? group : g) : [...own, group] };
    });
  }
  const onlyIn = (group: string) => state.saved.filter(id => groupsFor(id).every(g => g.id === group));
  // 다른 그룹에도 저장한 곳은 남기고, 이 그룹에만 있던 곳은 저장도 취소한다.
  function removeGroup(group: string) {
    update(latest => {
      const list = groupList(latest);
      let places: Pick<State, "savedIn" | "savedAlso"> = latest;
      const kept = latest.saved.filter(id => {
        const ids = groupsIn(latest, list, id).map(g => g.id);
        if (!ids.includes(group)) return true;
        const others = ids.filter(other => other !== group);
        places = putIn(places, id, others);
        return others.length > 0;
      });
      return {
        saved: kept, savedIn: places.savedIn, savedAlso: places.savedAlso,
        saveGroups: (latest.saveGroups ?? []).filter(g => g.id !== group),
        ...(defaultGroups.some(g => g.id === group) && { removedGroups: [...new Set([...(latest.removedGroups ?? []), group])] }),
      };
    });
  }
  const isOpen = (p: Place) => isPlaceOpen(p, opened);
  const locked = (p: Place) => !isOpen(p);
  const countOpen = (list: readonly Place[]) => countOpenPlaces(list, opened);
  return { groups, groupFor, groupsFor, saveIn, keepGroup, removeGroup, onlyIn, saved, locked, isOpen, countOpen, back };
}
