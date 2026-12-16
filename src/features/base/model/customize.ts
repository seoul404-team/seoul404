import type { CustomizeTab } from "../../../shared/navigation/state";
export const labels: Record<CustomizeTab, string> = {
  outfit: "착용",
  items: "서울템",
  furniture: "가구",
  wall: "벽지",
  floor: "바닥",
};
export const tabKeys = Object.keys(labels) as CustomizeTab[];
export function initialTab(state: unknown): CustomizeTab {
  const tab = (state as { tab?: CustomizeTab } | null)?.tab;
  return tab && tabKeys.includes(tab) ? tab : "outfit";
}
