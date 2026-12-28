import type { districtBoundaries } from "./districtBoundaries";

export const districtColors = {
  gangnam: "#272729",
  namsan: "#D4FC4F",
  mangwon: "#893FFF",
  seongsu: "#FF6F00",
  euljiro: "#FF3BA7",
} satisfies Record<keyof typeof districtBoundaries, string>;
