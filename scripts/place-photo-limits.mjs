import { galleryWidth, heroWidth } from "../netlify/media/resize.mjs";

export function addPhotoLimits(limits, place, photo) {
  // 같은 파일이 여러 장소나 용도에 쓰이면 가장 작은 한도를 유지한다.
  const limit = (name, width) => limits.set(name, Math.min(limits.get(name) ?? width, width));
  limit(photo.hero, heroWidth);
  // prepare-static은 숨은 명소에 별도 시트 사진이 없으면 대표 사진을 그대로 쓴다.
  if (!place.unlock_game_code || photo.sheet !== photo.hero) limit(photo.sheet, galleryWidth);
  for (const name of photo.gallery) limit(name, galleryWidth);
}
