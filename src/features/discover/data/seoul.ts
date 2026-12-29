import { byId, places, type Place } from "../../places";

const highlights: Record<string, string[]> = {
  namsan: ["hanok", "jamdubong", "tower", "cable", "library", "piknic"],
  mangwon: ["market", "river", "street", "mangwon-09"],
  gangnam: ["coex", "starfield", "gangnam-03"],
  seongsu: ["forest", "yeonmu", "seongsu-07"],
  euljiro: ["euljiro-01", "euljiro-02", "euljiro-27"],
};

export function featured(area?: string, isOpen: (p: Place) => boolean = p => !p.game) {
  const ids = area ? highlights[area] : ["market", "tower", "gangnam-03", "seongsu-07", "euljiro-27", "mangwon-09"];
  const picks = ids.map(byId).filter((p): p is Place => !!p && (!area || p.area === area) && isOpen(p) && !p.visitOnHold);
  if (!area) return picks;
  const rest = places.filter(p => p.area === area && !p.game && !p.visitOnHold && !ids.includes(p.id));
  return [...picks, ...rest].slice(0, 3);
}
