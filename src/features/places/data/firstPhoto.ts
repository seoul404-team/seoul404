export const districtPhotos: Partial<Record<string, string>> = {
  gangnam: "gangnam-03",
  seongsu: "seongsu-07",
  euljiro: "euljiro-27",
};

export type PhotoPack = { area: string; url: string; sizes: Record<string, number> };

declare global {
  interface Window {
    placeGallery?: {
      ready: Map<string, Blob>;
      request: (id: string) => Promise<Blob | undefined> | undefined;
      prioritize: (area: string) => void;
    };
  }
}

// HTML head에서 독립적으로 실행한다. 현재 사진은 앱과 병렬로, 나머지는 낮은 우선순위로 받는다.
export function startGallery(packs: PhotoPack[], districts: typeof districtPhotos) {
  const path = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)?.type === "reload"
    ? "/" : location.pathname;
  const district = /^\/discover\/districts\/([a-z-]+)\/?$/.exec(path)?.[1];
  const id = district ? districts[district] : /^\/places\/([a-z0-9-]+)(?:\/detail)?\/?$/.exec(path)?.[1];
  const byId = new Map<string, PhotoPack>();
  for (const pack of packs) for (const key of Object.keys(pack.sizes)) byId.set(key, pack);
  const area = district ?? Object.keys(districts).find((key) => districts[key] === id) ?? (id && byId.get(id)?.area);
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const save = connection?.saveData || connection?.effectiveType?.endsWith("2g");
  const ready = new Map<string, Blob>();
  const pending = new Map<PhotoPack, Promise<void>>();
  const queue = packs.slice();
  function prioritize(target: string) {
    const rank = (p: PhotoPack) => p.area === "covers" ? 0 : p.area === target ? 1 : 2;
    queue.sort((a, b) => rank(a) - rank(b));
  }
  function read(pack: PhotoPack, priority: "high" | "low") {
    const existing = pending.get(pack);
    if (existing) return existing;
    const index = queue.indexOf(pack);
    if (index !== -1) queue.splice(index, 1);
    const request = fetch(pack.url, { priority, signal: AbortSignal.timeout(8000) })
      .then(async (response) => {
        if (!response.ok) return;
        const body = await response.blob();
        if (body.size !== Object.values(pack.sizes).reduce((sum, size) => sum + size, 0)) return;
        let offset = 0;
        for (const [key, size] of Object.entries(pack.sizes)) {
          ready.set(key, body.slice(offset, offset + size, "image/webp"));
          offset += size;
        }
      })
      .catch(() => undefined);
    pending.set(pack, request);
    return request;
  }
  function request(id: string) {
    const pack = byId.get(id);
    return pack && read(pack, "high").then(() => ready.get(id));
  }
  window.placeGallery = { ready, request, prioritize };
  const first = id ? request(id) : undefined;
  prioritize(area ?? "");
  function image(href: string, important: boolean) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = href;
    link.fetchPriority = important ? "high" : "low";
    document.head.append(link);
  }
  if (path === "/" || path === "/onboarding") image("/v8/profile/splash.svg", true);
  const sheet = !!id && !district && !path.includes("/detail");
  const maps = ["/v8/onboarding/gangnam.webp", "/v8/travel/map.webp"];
  const activeMap = sheet ? (area === "namsan" ? maps[1] : maps[0]) : path === "/discover" ? maps[0] : undefined;
  if (activeMap) image(activeMap, true);
  if (save) return;
  // HTML 파싱 직후에는 모듈과 첫 사진이 아직 전송 중일 수 있다.
  async function worker() {
    while (queue.length) await read(queue[0], "low");
  }
  document.addEventListener("DOMContentLoaded", async () => {
    await first;
    for (const map of maps) if (map !== activeMap) image(map, false);
    for (let i = 0; i < 3; i++) void worker();
  }, { once: true });
}
