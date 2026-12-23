export const districtPhotos: Partial<Record<string, string>> = {
  gangnam: "gangnam-03",
  seongsu: "seongsu-07",
  euljiro: "euljiro-27",
};

export type PhotoPack = { area: string; url: string; sizes: Record<string, number> };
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
      request: (id: string) => Promise<Blob | undefined> | undefined;
      prioritize: (area: string, pins?: string[]) => void;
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
  const discovery = /^\/discover\/?$/.test(path);
  const district = /^\/discover\/districts\/([a-z-]+)\/?$/.exec(path)?.[1];
  const id = district ? districts[district] : /^\/places\/([a-z0-9-]+)(?:\/detail)?\/?$/.exec(path)?.[1];
  const sheet = !!id && !district && !path.includes("/detail");
  const area = map ? (map[1] === "places" ? areas[map[2]] : map[2])
    : street?.[1] ? areas[street[1]] : list?.[1] ?? district ?? (id && areas[id]);
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const save = connection?.saveData || connection?.effectiveType?.endsWith("2g");
  const ready = new Map<string, Blob>();
  const tags = new Map<string, string>();
  const singles = new Map<string, { result: Promise<Blob | undefined>; packed: (photo: Blob) => void }>();
  const isPublic = (key: string) => Object.hasOwn(areas, key);
  const queue: PhotoPack[] = [];
  // 첫 발견 화면의 기본 중심은 N서울타워다. 지도 타일은 화면에서만 요청한다.
  let target = discovery ? areas.tower : area;
  let visiblePins: string[] = [];
  let started = discovery;
  let queued = false;
  let splash = (path === "/" || path === "/onboarding") && navigation !== "back_forward";

  function finishSplash() {
    if (!splash) return;
    splash = false;
    if (!started) warmSplash();
    else if (queued && latest) {
      void worker(latest);
      void worker(latest);
    }
  }

  function prioritize(next: string, pins: string[] = []) {
    target = next;
    visiblePins = pins;
    const rank = (p: PhotoPack) => pins.some(id => Object.hasOwn(p.sizes, id)) ? 0 :
      p.area === "covers" ? 1 : p.area === next ? 2 : 3;
    queue.sort((a, b) => rank(a) - rank(b));
  }

  function request(key: string) {
    if (!isPublic(key)) return;
    if (ready.has(key)) return Promise.resolve(ready.get(key));
    const pending = singles.get(key);
    if (pending) return pending.result;
    const variant = (key === id && sheet) || /^\/discover\/?$/.test(location.pathname) ? "sheet" : "hero";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    let packed!: (photo: Blob) => void;
    const pack = new Promise<Blob>(resolve => { packed = resolve; });
    const single = fetch("/media/" + variant + "/" + key, {
      priority: "high", signal: controller.signal,
    }).then(async (response) => {
      const tag = response.headers.get("X-Photo-Tag");
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/webp") || !tag) return;
      const blob = await response.blob();
      if (controller.signal.aborted || !blob.size || (tags.has(key) && tags.get(key) !== tag)) return;
      tags.set(key, tag);
      ready.set(key, blob);
      return blob;
    }).catch(() => undefined);
    // 같은 버전의 묶음이 먼저 도착하면 개별 다운로드를 더 기다리지 않는다.
    const result = Promise.race([single, pack]).finally(() => {
      clearTimeout(timeout);
      controller.abort();
      singles.delete(key);
    });
    singles.set(key, { result, packed });
    return result;
  }

  async function worker(catalog: Catalog) {
    while (queue.length) {
      // 재생 중에는 한 묶음씩 유휴 시간에 시작하고 사진은 디코딩하지 않는다.
      if (splash) {
        await new Promise<void>(resolve => {
          if (window.requestIdleCallback) window.requestIdleCallback(() => resolve());
          else window.requestAnimationFrame(() => resolve());
        });
      }
      const pack = queue.shift();
      if (!pack) return;
      const items = Object.entries(pack.sizes);
      if (items.every(([key]) => ready.has(key))) continue;
      try {
        const response = await fetch(pack.url, { priority: "low", signal: AbortSignal.timeout(10000) });
        if (!response.ok) continue;
        const body = await response.blob();
        if (body.size !== items.reduce((sum, [, size]) => sum + size, 0)) continue;
        let offset = 0;
        for (const [key, size] of items) {
          if (isPublic(key) && tags.get(key) === catalog.tags[key] && !ready.has(key)) {
            const photo = body.slice(offset, offset + size, "image/webp");
            ready.set(key, photo);
            singles.get(key)?.packed(photo);
          }
          offset += size;
        }
      } catch {
        // 사용자가 선택하면 개별 경로로 다시 받는다.
      }
    }
  }

  let latest: Catalog | undefined;
  function prepare() {
    if (!started || queued || !latest || save) return;
    queued = true;
    queue.push(...Object.values(latest.packs));
    prioritize(target ?? "", visiblePins);
    for (let i = 0; i < (splash ? 1 : 3); i++) void worker(latest);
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
      latest = catalog;
      prepare();
      return catalog.tags;
    } catch {
      // 목록 장애 중에도 개별 사진을 요청할 수 있다.
    }
  }

  const first = id ? request(id) : undefined;
  window.placeGallery = { ready, tags, versions, initial: versions(), saveData: !!save, isPublic, request, prioritize, warmSplash, finishSplash };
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
    if (started || save) return;
    for (const map of maps) image(map, false);
    started = true;
    prepare();
  }
  if (save || splash) return;
  document.addEventListener("DOMContentLoaded", async () => {
    await first;
    for (const map of maps) if (map !== activeMap) image(map, false);
    started = true;
    prepare();
  }, { once: true });
}
