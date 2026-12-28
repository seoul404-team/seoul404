export { illustratedFurniture as furnitureSprite } from "./interiorArt";

// Use the exact room artwork in the picker, including the lower panels.
export function wallpaperArt(index:number,_sample=false) {
  return "/v8/studio/3-"+(index+18)+".png";
}
