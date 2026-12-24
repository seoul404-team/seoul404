export const districtPhotos: Partial<Record<string, string>> = {
  gangnam: "gangnam-03",
  seongsu: "seongsu-07",
  euljiro: "euljiro-27",
};

export type PhotoPack = { area: string; url: string; sizes: Record<string, number> };
export type GalleryTransfer = { data: ArrayBuffer; indexLength: number };
type Catalog = { tags: Record<string, string | null>; packs: Record<string, PhotoPack> };

declare global {
  interface Window {
    placeGallery?: {
      ready: Map<string, Blob>;
      tags: Map<string, string>;
      versions: () => Promise<unknown>;
      initial: Promise<unknown>;
      saveData: boolean;
      isPublic: (id: string) => boolean;
      request: (id: string) => Promise<Blob | null | undefined> | undefined;
      requestAlbum: (id: string) => Promise<GalleryTransfer | undefined> | undefined;
      warmSplash: () => void;
      finishSplash: () => void;
    };
  }
}

// HTML에서 앱보다 먼저 실행된다. 첫 사진은 버전 목록과 독립적으로 요청한다.
export function startGallery(areas: Record<string, string>, districts: typeof districtPhotos) {
  const navigation = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)?.type;
  const reload = navigation === "reload";
  const map = /^\/discover\/(districts|places)\/([a-z0-9-]+)\/map\/?$/.exec(location.pathname);
  const list = /^\/discover\/districts\/([a-z-]+)\/places\/?$/.exec(location.pathname);
  const street = /^\/discover\/map(?:\/([a-z0-9-]+))?\/?$/.exec(location.pathname);
  const path = reload && !map && !list && !street ? "/" : location.pathname;
  const district = /^\/discover\/districts\/([a-z-]+)\/?$/.exec(path)?.[1];
  const id = district ? districts[district] : /^\/places\/([a-z0-9-]+)(?:\/detail)?\/?$/.exec(path)?.[1];
  const sheet = !!id && !district && !path.includes("/detail");
  const area = map ? (map[1] === "places" ? areas[map[2]] : map[2])
    : street?.[1] ? areas[street[1]] : list?.[1] ?? district ?? (id && areas[id]);
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const save = connection?.saveData || connection?.effectiveType?.endsWith("2g");
  const ready = new Map<string, Blob>();
  const tags = new Map<string, string>();
  const singles = new Map<string, Promise<Blob | null | undefined>>();
  const albums = new Map<string, Promise<GalleryTransfer | undefined>>();
  const isPublic = (key: string) => Object.hasOwn(areas, key);
  const splash = (path === "/" || path === "/onboarding") && navigation !== "back_forward";
  let warmed = false;

  function request(key: string) {
    if (!isPublic(key)) return;
    if (ready.has(key)) return Promise.resolve(ready.get(key));
    const pending = singles.get(key);
    if (pending) return pending;
    const variant = (key === id && sheet) || /^\/discover\/?$/.test(location.pathname) ? "sheet" : "hero";
    const controller = new AbortController();
    let timeout = setTimeout(() => controller.abort(), 3000);
    const single = fetch("/media/" + variant + "/" + key, {
      priority: "high", signal: controller.signal,
    }).then(async (response) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => controller.abort(), 8000);
      if ([401, 403, 404, 410].includes(response.status)) return null;
      const tag = response.headers.get("X-Photo-Tag");
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/webp") || !tag) return;
      const blob = await response.blob();
      if (controller.signal.aborted || !blob.size || (tags.has(key) && tags.get(key) !== tag)) return;
      tags.set(key, tag);
      if (ready.size >= 16) ready.delete(ready.keys().next().value!);
      ready.set(key, blob);
      return blob;
    }).catch(() => undefined);
    const result = single.then(blob => {
      clearTimeout(timeout);
      if (blob) singles.delete(key);
      // 앱이 초기 HTML과 같은 사진을 곧바로 요청할 때 CDN 장애를 다시 기다리지 않는다.
      else setTimeout(() => singles.delete(key), 5000);
      return blob;
    });
    singles.set(key, result);
    return result;
  }

  function requestAlbum(key: string) {
    if (!isPublic(key)) return;
    const pending = albums.get(key);
    if (pending) return pending;
    const controller = new AbortController();
    let timeout = setTimeout(() => controller.abort(), 2000);
    const album = fetch("/media/gallery/" + key, { priority: "high", signal: controller.signal })
      .then(async response => {
        clearTimeout(timeout);
        if (!response.ok || !response.headers.get("content-type")?.startsWith("application/octet-stream")) return;
        const indexLength = Number(response.headers.get("X-Gallery-Index-Length"));
        if (!Number.isSafeInteger(indexLength) || indexLength <= 0) return;
        timeout = setTimeout(() => controller.abort(), 8000);
        return { indexLength, data: await response.arrayBuffer() };
      }).catch(() => undefined).finally(() => {
        clearTimeout(timeout);
        // 직접 진입에서 앱이 마운트할 때 HTML이 먼저 시작한 요청을 이어 받는다.
        setTimeout(() => albums.delete(key), 5000);
      });
    albums.set(key, album);
    return album;
  }

  async function versions() {
    try {
      const response = await fetch("/media/versions", { priority: "low", signal: AbortSignal.timeout(10000) });
      if (!response.ok) return;
      const catalog: Catalog = await response.json();
      if (!catalog.tags || !catalog.packs) return;
      for (const [key, tag] of Object.entries(catalog.tags)) {
        if (tag && isPublic(key) && !tags.has(key)) tags.set(key, tag);
      }
      return catalog.tags;
    } catch {
      // 목록 장애 중에도 개별 사진을 요청할 수 있다.
    }
  }

  if (id) void request(id);
  const albumId = street?.[1] ?? (map?.[1] === "places" ? map[2] : undefined) ?? (path.endsWith("/detail") ? id : undefined);
  if (albumId && !save) {
    void request(albumId);
    void requestAlbum(albumId);
  }
  window.placeGallery = { ready, tags, versions, initial: versions(), saveData: !!save, isPublic, request, requestAlbum, warmSplash, finishSplash: warmSplash };
  function image(href: string, important: boolean) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = href;
    link.fetchPriority = important ? "high" : "low";
    document.head.append(link);
  }
  const maps = ["/v8/travel/map.webp", "/v8/onboarding/gangnam.webp"];
  const activeMap = sheet || map ? (area === "namsan" ? maps[0] : maps[1]) : undefined;
  if (activeMap) image(activeMap, true);
  // 온보딩은 문서 로드 시점 대신 스플래시가 첫 프레임을 그린 뒤 시작한다.
  function warmSplash() {
    if (warmed || save || !splash) return;
    warmed = true;
    for (const map of maps) image(map, false);
  }
  if (save || splash) return;
  document.addEventListener("DOMContentLoaded", () => {
    for (const map of maps) if (map !== activeMap) image(map, false);
  }, { once: true });
}
