import type { Place } from "../../places";
import type { SaveGroup } from "../../progress";

// 선택 순간에 새 요청이 발생하지 않도록 작은 지도 UI만 앱과 함께 전달한다.
const art = import.meta.glob<string>([
  "/public/v8/discovery/*.svg",
  "!/public/v8/discovery/{focus,guide,guide-active}.svg",
  "/public/v8/discovery/popo.webp",
  "/public/v8/confirmed/{popo,location-sleeping}.webp",
], { eager: true, query: "?inline", import: "default" });

export type CategoryIcon = "bowl" | "cup" | "camera" | "tree" | "book";
type MapIcon = CategoryIcon | SaveGroup["shape"] | "jump" | "peek" | "share" | "ears" | "gem";

// 지도 핀과 카테고리 칩이 같은 그림을 쓴다.
export const categoryIcons: Record<string, CategoryIcon> = { "먹거리": "bowl", "카페/바": "cup", "볼거리": "camera", "산책": "tree" };
export const placeIcon = (place: Place) => place.id === "library" ? "book" : place.id === "market-shinheung" ? "bowl" : categoryIcons[place.category] ?? "camera";
// 카테고리를 고르면 지도 핀도 칩과 같은 색이 된다.
export const chipColors: Record<string, string> = { "저장한 곳": "#ff9191", "숨은 명소": "#6cc5f2", "먹거리": "#f6c544", "카페/바": "#d39d6e", "볼거리": "#84a4f7", "산책": "#58cfb6" };

// 저장된 그룹을 그대로 쓰기 위해 기록하는 이름은 두고 그림만 바꾼다. cat은 털실, yarn은 네잎클로버로 그린다.
const shapeArt: Partial<Record<MapIcon, string>> = { cat: "yarn", yarn: "clover" };
const artName = (name: MapIcon) => shapeArt[name] ?? name;

export const mapIcon = (name: MapIcon) => art[`/public/v8/discovery/${artName(name)}.svg`];
// 고르지 않은 저장 그룹의 선 그림. 발바닥의 선 그림은 파일 이름이 save다.
export const outlineIcon = (shape: SaveGroup["shape"]) => art[`/public/v8/discovery/${shape === "paw" ? "save" : `${artName(shape)}-line`}.svg`];
export const walkingPopo = art["/public/v8/discovery/popo.webp"];
export const locationPopo = {
  ask: art["/public/v8/confirmed/popo.webp"],
  denied: art["/public/v8/confirmed/location-sleeping.webp"],
};
