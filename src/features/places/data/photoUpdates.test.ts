import { afterEach, expect, it, vi } from "vitest";
import { startGallery, districtPhotos } from "./firstPhoto";
import { applyPhotoVersions, cachedPhoto, getPlacePhoto, subscribePhoto, watchPlacePhotos } from "./photos";

const a = "a".repeat(32) + "-1";
const b = "b".repeat(32) + "-1";
const c = "c".repeat(32) + "-1";
const reply = (body: string) => new Response(body, { headers: { "Content-Type": "image/webp" } });
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function visit(pathname: string, fetch: typeof globalThis.fetch) {
  const events = new EventTarget();
  let background!: () => Promise<void>;
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("window", { setInterval, clearInterval });
  vi.stubGlobal("location", { pathname });
  vi.stubGlobal("document", {
    addEventListener: (name: string, fn: () => Promise<void>) => {
      if (name === "DOMContentLoaded") background = fn;
      else events.addEventListener(name, fn);
    },
    removeEventListener: events.removeEventListener.bind(events),
    head: { append: () => {} }, createElement: () => ({}),
  });
  startGallery([{
    area: "gangnam", url: "/pack", sizes: { "gangnam-03": 3, "gangnam-19": 3 },
    tags: { "gangnam-03": a, "gangnam-19": a },
  }], districtPhotos);
  return { background, gallery: window.placeGallery! };
}

it("개별 사진을 즉시 받고 같은 경로의 변경분만 갱신하며 묶음이 나중에 도착해도 유지한다", async () => {
  let finish!: (response: Response) => void;
  const feed = new Promise<Response>((resolve) => { finish = resolve; });
  const fetch = vi.fn(async (url) => {
    if (url === "/media/versions") return feed;
    if (url === "/pack") return new Response("oldtwo");
    return reply(url.startsWith("/media/photos") ? "new" : "old");
  });
  const { background, gallery } = visit("/discover/districts/gangnam", fetch);
  const id = "gangnam-03";
  const refresh = vi.fn(() => getPlacePhoto(id));
  const off = subscribePhoto(id, refresh);
  const stop = watchPlacePhotos();
  expect(await (await getPlacePhoto(id))?.text()).toBe("old");
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/assets/photos/gangnam-03-" + a + ".webp", "/media/versions"]);
  const next = { [id]: b, "gangnam-19": a, ilmi: b };
  finish(Response.json(next));
  await vi.waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  expect(await (await getPlacePhoto(id))?.text()).toBe("new");
  applyPhotoVersions(next);
  await background();
  await vi.waitFor(() => expect(gallery.ready.size).toBe(2));
  expect(await cachedPhoto(id)?.text()).toBe("new");
  expect(await cachedPhoto("gangnam-19")?.text()).toBe("two");
  expect(fetch.mock.calls.slice(2).map(([url]) => url)).toEqual(["/media/photos/" + id + "/" + b, "/pack"]);
  applyPhotoVersions({ [id]: null });
  expect(await getPlacePhoto(id)).toBeUndefined();
  applyPhotoVersions({ [id]: a });
  expect(await (await getPlacePhoto(id))?.text()).toBe("old");
  off();
  stop();
});

it("다른 화면의 교체분도 미리 받고, 이전 요청이 늦어도 최신 사진만 남긴다", async () => {
  const id = "gangnam-19";
  let finish!: (response: Response) => void;
  const slow = new Promise<Response>((resolve) => { finish = resolve; });
  const fetch = vi.fn(async (url) => {
    if (url === "/media/versions") return Response.json({});
    if (url.endsWith(b)) return slow;
    return reply("newest");
  });
  visit("/", fetch);
  applyPhotoVersions({ [id]: b });
  const request = getPlacePhoto(id);
  applyPhotoVersions({ [id]: c });
  await vi.waitFor(() => expect(cachedPhoto(id)).toBeTruthy());
  finish(reply("late"));
  await request;
  expect(await cachedPhoto(id)?.text()).toBe("newest");
  expect(fetch).toHaveBeenCalledTimes(3);
});

it("보이는 탭만 주기적으로 확인하고 서버 오류와 잘못된 버전은 무시한다", async () => {
  vi.useFakeTimers();
  const fetch = vi.fn(async () => new Response("unavailable", { status: 502 }));
  const { gallery } = visit("/", fetch);
  gallery.ready.set("gangnam-03", new Blob(["ok"]));
  const stop = watchPlacePhotos();
  await vi.advanceTimersByTimeAsync(45000);
  expect(fetch).toHaveBeenCalledTimes(2);
  applyPhotoVersions({ "gangnam-03": "../../invalid" });
  expect(await cachedPhoto("gangnam-03")?.text()).toBe("ok");
  Object.defineProperty(document, "hidden", { value: true });
  await vi.advanceTimersByTimeAsync(45000);
  stop();
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("확인한 변경분을 재방문 때 우선하고 404 오류를 원본으로 우회하지 않고 재시도한다", async () => {
  const id = "gangnam-03";
  const saved = JSON.stringify({ [id]: [a, b] });
  vi.stubGlobal("localStorage", { getItem: () => saved, setItem: vi.fn(), removeItem: vi.fn() });
  let attempts = 0;
  const fetch = vi.fn(async (url) => {
    if (url === "/media/versions") return Response.json({ [id]: b });
    return ++attempts === 1 ? new Response(null, { status: 404 }) : reply("fixed");
  });
  visit("/discover/districts/gangnam", fetch);
  const stop = watchPlacePhotos();
  await getPlacePhoto(id);
  applyPhotoVersions({ [id]: b });
  await vi.waitFor(() => expect(cachedPhoto(id)).toBeTruthy());
  expect(await cachedPhoto(id)?.text()).toBe("fixed");
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/media/versions", ...Array(2).fill("/media/photos/" + id + "/" + b)]);
  stop();
});
