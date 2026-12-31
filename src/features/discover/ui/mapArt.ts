import type { SaveGroup } from "../../progress";

// 선택 순간에 새 요청이 발생하지 않도록 작은 지도 UI만 앱과 함께 전달한다.
const art = import.meta.glob<string>([
  "/public/v8/discovery/*.svg",
  "!/public/v8/discovery/{focus,guide,guide-active}.svg",
  "/public/v8/discovery/popo.webp",
  "/public/v8/confirmed/{popo,location-sleeping}.webp",
], { eager: true, query: "?inline", import: "default" });

export type CategoryIcon = "bowl" | "cup" | "scope" | "yarn" | "book";
type MapIcon = CategoryIcon | SaveGroup["shape"] | "bubble" | "jump" | "peek" | "share" | "ears" | "gem";

// 지도 핀과 카테고리 칩이 같은 그림을 쓴다.
export const categoryIcons: Record<string, CategoryIcon> = { "먹거리": "bowl", "카페/바": "cup", "볼거리": "scope", "산책": "yarn" };

export const mapIcon = (name: MapIcon) => art[`/public/v8/discovery/${name}.svg`];
export const walkingPopo = art["/public/v8/discovery/popo.webp"];
export const locationPopo = {
  ask: art["/public/v8/confirmed/popo.webp"],
  denied: art["/public/v8/confirmed/location-sleeping.webp"],
};
