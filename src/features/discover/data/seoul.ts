import { byId, places, type Place } from "../../places";

// 2-1 서울 개요도(430×932). 동네별 고정 앵커이며 GPS 좌표가 아니다.
// 개별 지점이 등록되지 않은 장소에서 동네 위치를 안내한다.
const districts = [
  { area: "mangwon", x: 64, y: 244 },
  { area: "euljiro", x: 220, y: 214 },
  { area: "namsan", x: 145, y: 443 },
  { area: "seongsu", x: 339, y: 377 },
  { area: "gangnam", x: 269, y: 607 },
] as const;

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

export function overviewPins(results: Place[]) {
  return districts
    .map((pin) => ({ ...pin, members: results.filter((p) => p.area === pin.area) }))
    .filter(({ members }) => members.length);
}
