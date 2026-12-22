// 동네 표지와 추천 장소가 같은 사진을 사용하므로 장소 ID로 요청을 합친다.
export const districtPhotos: Partial<Record<string, string>> = {
  gangnam: "gangnam-03",
  seongsu: "seongsu-07",
  euljiro: "euljiro-27",
};

declare global {
  interface Window {
    firstPlacePhoto?: { id: string; result: Promise<Blob | undefined> };
  }
}

// 운영 HTML의 head에서 실행한다. 앱이 시작되기 전에는 공개 장소만 선택할 수 있다.
export function startFirstPhoto(
  origin: string,
  apikey: string,
  districts: typeof districtPhotos,
  open: string[],
  namsan: string[],
) {
  if ((performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload") return;
  const path = location.pathname;
  if (/^\/discover\/?$/.test(path)) new Image().src = "/v8/onboarding/gangnam.webp";
  const district = /^\/discover\/districts\/([a-z-]+)\/?$/.exec(path);
  const id = district ? districts[district[1]] : /^\/places\/([a-z0-9-]+)(?:\/detail)?\/?$/.exec(path)?.[1];
  if (!id || !open.includes(id)) return;
  if (!district && !path.includes("/detail")) {
    new Image().src = namsan.includes(id) ? "/v8/travel/map.webp" : "/v8/onboarding/gangnam.webp";
  }
  const result = fetch(origin + "/storage/v1/object/place-images/" + id + ".webp", {
    headers: { apikey },
    priority: "high",
  }).then((response) => response.ok ? response.blob() : undefined).catch(() => undefined);
  window.firstPlacePhoto = { id, result };
}
