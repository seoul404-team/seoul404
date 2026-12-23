export const districtPhotos: Partial<Record<string, string>> = {
  gangnam: "gangnam-03",
  seongsu: "seongsu-07",
  euljiro: "euljiro-27",
};

export type PhotoPack = { area: string; url: string; sizes: Record<string, number>; tags?: Record<string, string> };

declare global {
  interface Window {
    placeGallery?: {
      ready: Map<string, Blob>;
      tags: Map<string, string>;
      versions: () => Promise<unknown>;
      initial: Promise<unknown>;
      saveData: boolean;
      hints: Record<string, string | null>;
      remember: (versions: Map<string, string | null>) => void;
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
  const tags = new Map<string, string>();
  for (const pack of packs) {
    for (const key of Object.keys(pack.sizes)) byId.set(key, pack);
    for (const [key, tag] of Object.entries(pack.tags ?? {})) tags.set(key, tag);
  }
  const area = district ?? Object.keys(districts).find((key) => districts[key] === id) ?? (id && byId.get(id)?.area);
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const save = connection?.saveData || connection?.effectiveType?.endsWith("2g");
  const ready = new Map<string, Blob>();
  const singles = new Map<string, Promise<Blob | undefined>>();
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
          if (!ready.has(key)) ready.set(key, body.slice(offset, offset + size, "image/webp"));
          offset += size;
        }
      })
      .catch(() => undefined);
    pending.set(pack, request);
    return request;
  }
  function request(id: string) {
    const pack = byId.get(id);
    if (!pack) return;
    if (ready.has(id)) return Promise.resolve(ready.get(id));
    const tag = tags.get(id);
    if (!tag) return read(pack, "high").then(() => ready.get(id));
    const existing = singles.get(id);
    if (existing) return existing;
    // 직접 진입이나 빠른 선택에는 묶음 전체를 기다리지 않는다.
    const single = fetch("/assets/photos/" + id + "-" + tag + ".webp", {
      priority: "high", signal: AbortSignal.timeout(5000),
    }).then(async (response) => {
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/webp")) return;
      const blob = await response.blob();
      if (blob.size === pack.sizes[id] && !ready.has(id)) ready.set(id, blob);
    }).catch(() => undefined).then(() => {
      singles.delete(id);
      return ready.get(id);
    });
    singles.set(id, single);
    return single;
  }
  // 이전 방문에서 확인한 변경분만 기억한다. 새 빌드의 원본과 다르면 무시한다.
  const hints: Record<string, string | null> = {};
  const storageKey = "seoul404:photo-versions";
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    for (const [key, tag] of tags) {
      const pair = saved[key];
      if (Array.isArray(pair) && pair[0] === tag && (pair[1] === null || /^[a-f0-9]{32}(?:-[0-9]+)?$/.test(pair[1])))
        hints[key] = pair[1];
    }
  } catch { /* 브라우저 저장소가 차단되어도 첫 요청은 계속한다. */ }
  function remember(versions: Map<string, string | null>) {
    const changes = [...versions].filter(([key, value]) => tags.has(key) && tags.get(key) !== value);
    try {
      if (changes.length)
        localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(changes.map(([key, value]) => [key, [tags.get(key), value]]))));
      else localStorage.removeItem(storageKey);
    } catch { /* 메모리에서만 유지한다. */ }
  }
  const first = id && !Object.hasOwn(hints, id) ? request(id) : undefined;
  async function versions() {
    if (!tags.size) return;
    try {
      const response = await fetch("/media/versions", { priority: "low", signal: AbortSignal.timeout(10000) });
      if (response.ok) return await response.json();
    } catch {
      // 일시적인 장애가 있어도 마지막으로 확인한 사진을 유지한다.
    }
  }
  window.placeGallery = { ready, tags, hints, remember, versions, initial: versions(), saveData: !!save, request, prioritize };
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
