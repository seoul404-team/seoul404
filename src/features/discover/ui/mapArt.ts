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
// 지도 아래쪽 자리를 서로 이어받는 시트
export const mapSheets = ".sm-card, .sm-found, .sm-saved";

type MapIcon = CategoryIcon | SaveGroup["shape"] | "jump" | "peek" | "share" | "ears" | "gem";

// 지도 핀과 카테고리 칩이 같은 그림을 쓴다.
export const categoryIcons: Record<string, CategoryIcon> = { "먹거리": "bowl", "카페/바": "cup", "볼거리": "camera", "산책": "tree" };
export const placeIcon = (place: Place) => place.id === "library" ? "book" : place.id === "market-shinheung" ? "bowl" : categoryIcons[place.category] ?? "camera";
// 카테고리를 고르면 지도 핀도 칩과 같은 색이 된다.
export const chipColors: Record<string, string> = { "저장한 곳": "#ff9191", "숨은 명소": "#6cc5f2", "먹거리": "#f6c544", "카페/바": "#d39d6e", "볼거리": "#84a4f7", "산책": "#58cfb6" };

export const mapIcon = (name: MapIcon) => art[`/public/v8/discovery/${name}.svg`];
// 고르지 않은 저장 그룹의 선 그림. 발바닥의 선 그림은 파일 이름이 save다.
export const outlineIcon = (shape: SaveGroup["shape"]) => art[`/public/v8/discovery/${shape === "paw" ? "save" : `${shape}-line`}.svg`];
// 검은 바탕에서 색을 뒤집을 때 쓴다. 고양이는 뒤집어도 눈동자가 까맣게 남는 그림이 따로 있다.
export const pickedIcon = (shape: SaveGroup["shape"]) => art[`/public/v8/discovery/${shape === "cat" ? "cat-picked" : shape}.svg`];
// 저장한 핀은 검은 바탕에 밝은 그림이라, 고양이는 눈동자가 검게 뚫린 그림을 쓴다.
export const pinIcon = (shape: SaveGroup["shape"]) => art[`/public/v8/discovery/${shape === "cat" ? "cat-pin" : shape}.svg`];
export const walkingPopo = art["/public/v8/discovery/popo.webp"];
export const locationPopo = {
  ask: art["/public/v8/confirmed/popo.webp"],
  denied: art["/public/v8/confirmed/location-sleeping.webp"],
};
