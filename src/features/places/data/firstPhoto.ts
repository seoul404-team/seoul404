export type PhotoPack = { area: string; url: string; sizes: Record<string, number> };
export type StaticPhotos = Record<string, { hero: string; sheet: string; gallery: string[]; unlock?: [string, number] }>;
export type GalleryTransfer = { data: ArrayBuffer; indexLength: number };
type Catalog = { tags: Record<string, string | null>; packs: Record<string, PhotoPack> };

declare global {
  interface Window {
    placeGallery?: {
      staticPhotos?: StaticPhotos;
      ready: Map<string, Blob>;
      tags: Map<string, string>;
      versions: () => Promise<unknown>;
      initial?: Promise<unknown>;
      saveData: boolean;
      isPublic: (id: string) => boolean;
      request: (id: string) => Promise<Blob | null | undefined> | undefined;
      requestAlbum: (id: string) => Promise<GalleryTransfer | undefined> | undefined;
    };
  }
}

// HTML에서 앱보다 먼저 실행된다. 첫 사진은 버전 목록과 독립적으로 요청한다.
export function startGallery(areas: Record<string, string>, staticPhotos?: StaticPhotos, storageKey?: string, base = "/") {
  const pathname = location.pathname.slice(base.length - 1);
  const navigation = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)?.type;
  const reload = navigation === "reload";
  const map = /^\/discover\/(districts|places)\/([a-z0-9-]+)\/map\/?$/.exec(pathname);
  const list = /^\/discover\/districts\/([a-z-]+)\/places\/?$/.exec(pathname);
  const street = /^\/discover\/map(?:\/([a-z0-9-]+))?\/?$/.exec(pathname);
  const path = reload && !map && !list && !street ? "/" : pathname;
  const id = /^\/places\/([a-z0-9-]+)(?:\/detail)?\/?$/.exec(path)?.[1];
  const sheet = !!id && !path.includes("/detail");
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const save = connection?.saveData || connection?.effectiveType?.endsWith("2g");
  // 작은 사진을 여러 장 보여 주는 화면은 640px 전송본을 쓴다.
  const small = /^\/(discover(\/places|\/districts\/[a-z-]+\/places|\/courses\/[a-z-]+)?|my\/saved)\/?$/;
  const ready = new Map<string, Blob>();
  const tags = new Map<string, string>();
  const singles = new Map<string, Promise<Blob | null | undefined>>();
  const albums = new Map<string, Promise<GalleryTransfer | undefined>>();
  const isPublic = (key: string) => Object.hasOwn(areas, key);

  function request(key: string) {
    const variant = (key === id && sheet) || small.test(pathname) ? "sheet" : "hero";
    const file = staticPhotos?.[key]?.[variant] ?? key.match(/^\/media\/static\/([a-f0-9]{24}\.webp)$/)?.[1];
    if (staticPhotos ? !file : !isPublic(key)) return;
    if (ready.has(key)) return Promise.resolve(ready.get(key));
    const pending = singles.get(key);
    if (pending) return pending;
    const controller = new AbortController();
    let timeout = setTimeout(() => controller.abort(), 3000);
    const url = file ? base + "media/static/" + file : "/media/" + variant + "/" + key;
    const single = fetch(url, {
      priority: "high", signal: controller.signal,
    }).then(async (response) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => controller.abort(), 8000);
      if ([401, 403, 404, 410].includes(response.status)) return null;
      const tag = file ?? response.headers.get("X-Photo-Tag");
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
    if (staticPhotos) {
      for (const file of staticPhotos[key]?.gallery.slice(0, 2) ?? []) void request("/media/static/" + file);
      return;
    }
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

  // 직접 진입한 숨은 명소는 저장된 별이 충분할 때만 앱과 병렬로 준비한다.
  function canStart(key: string) {
    if (isPublic(key)) return true;
    const unlock = staticPhotos?.[key]?.unlock;
    if (!unlock || !storageKey) return false;
    try {
      const state = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      const stars = state?.best?.[unlock[0]];
      return state?.onboarded === true && Number.isInteger(stars) && stars <= 3 && stars >= unlock[1];
    } catch {
      return false;
    }
  }

  if (id && canStart(id)) void request(id);
  const albumId = street?.[1] ?? (map?.[1] === "places" ? map[2] : undefined) ?? (path.endsWith("/detail") ? id : undefined);
  if (albumId && !save && canStart(albumId)) {
    void request(albumId);
    void requestAlbum(albumId);
  }
  const initial = !staticPhotos && (id || albumId) ? versions() : undefined;
  window.placeGallery = { staticPhotos, ready, tags, versions, initial, saveData: !!save, isPublic, request, requestAlbum };
}
