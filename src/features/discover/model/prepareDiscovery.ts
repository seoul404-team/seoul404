import { districtView, publicPoints } from "../data/discoveryPoints";
import { prepareMap } from "./mapDesign";

export function prepareDiscovery() {
  if (window.placeGallery?.saveData) return;
  prepareMap(districtView("gangnam", publicPoints));
}
