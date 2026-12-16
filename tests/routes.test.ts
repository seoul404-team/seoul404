import { expect, it, describe } from "vitest";
import { createMemoryRouter, matchRoutes } from "react-router";
import { createSeoulRoutes } from "../src/app/router";
import { createDemoServices } from "../src/demo/services";
import { paths, tabs, href } from "../src/shared/navigation/paths";
import { readFocus, mapState } from "../src/shared/navigation/state";
import { initialTab } from "../src/features/base/model/customize";
import { filterCards } from "../src/features/collection/model/filterCards";

const routes = createSeoulRoutes(createDemoServices());
const tabIds = new Set<string>(tabs.map((t) => t.page));
describe("모든 화면", () => {
  it("중복 없는 33개 경로", () => {
    expect(new Set(Object.values(paths)).size).toBe(33);
    expect(
      routes[0].children
        ?.flatMap((r) => r.children ?? r)
        .filter((r) => r.path && r.path !== "*"),
    ).toHaveLength(33);
  });
  for (const [id, path] of Object.entries(paths)) {
    it(id, () => {
      const url = path.replace(/:\w+/g, "xyz");
      const chain = matchRoutes(routes, url)!;
      expect(chain.at(-1)?.route.id).toBe(id);
      expect(chain.some((m) => m.route.id === "tabs")).toBe(tabIds.has(id));
      expect(url).not.toMatch(/[?#]/);
    });
  }
});
it("한글과 공백을 포함한 경로를 한 번만 인코딩", () => {
  const path = href.district("망원 동");
  expect(matchRoutes(routes, path)?.at(-1)?.params.districtId).toBe("망원 동");
  expect(() => href.place("p1?tab=items")).toThrow();
  expect(() => href.play("../")).toThrow();
});
it("임시 선택과 검색어를 주소에서 분리", () => {
  expect(readFocus(mapState("place", "p0"))?.id).toBe("p0");
  expect(readFocus(undefined)).toBeNull();
  expect(initialTab({ tab: "bad" })).toBe("outfit");
  expect(initialTab({ tab: "items" })).toBe("items");
  expect(
    filterCards([{ id: "i1", title: "호떡 쿠션", kind: "item" }], " 호떡 "),
  ).toHaveLength(1);
});
async function setup() {
  const api = createDemoServices();
  const router = createMemoryRouter(createSeoulRoutes(api), {
    initialEntries: ["/"],
  });
  async function go(
    url: string,
    target: string,
    values?: Record<string, string>,
  ) {
    const data = new FormData();
    for (const [k, v] of Object.entries(values ?? {})) data.set(k, v);
    await router.navigate(
      url,
      values ? { formMethod: "post", formData: data } : {},
    );
    expect(router.state.location.pathname).toBe(target);
    expect(router.state.location.search).toBe("");
    expect(router.state.errors).toBeNull();
  }
  await go("/", paths.onboarding);
  return { router, go, api };
}
it("첫 진입과 직접 접근, 등록된 경로의 이전 쿼리 제거", async () => {
  const { router, go } = await setup();
  await go(href.play("g1"), paths.onboarding);
  await go(paths.onboarding, paths.discover, { dates: "saved" });
  await go("/discover?place=p0", paths.discover);
  await go(paths.onboarding, paths.discover);
  await go("/my/saved", "/my/saved");
  expect(router.state.matches.at(-1)?.route.id).toBe("notFound");
  router.dispose();
});
it("두 챕터 진행, 잠금, 재도전 및 중복 보상 방지", async () => {
  const { router, go, api } = await setup();
  await go(paths.onboarding, paths.base, { dates: "skip" });
  await go(href.play("g2"), paths.exploration);
  await go(href.comic("namsan"), paths.exploration);
  await go(paths.share, paths.recovery);
  await go(href.place("p1"), href.place("p1"));
  expect(router.state.loaderData.place).not.toHaveProperty("name");
  const submit = async (gameId: string, runId: string, outcome: string) =>
    go(href.play(gameId), href.result(runId), { runId, outcome });
  await submit("g1", "try", "lose");
  await go(href.cards("try"), href.result("try"));
  await submit("g1", "r1", "win");
  await submit("g1", "r1", "win");
  await go(href.cards("r1"), href.cards("r1"));
  await go(href.place("p1"), href.place("p1"));
  expect(router.state.loaderData.place).toHaveProperty("name");
  await submit("g1", "r2", "win");
  await go(href.cards("r2"), href.result("r2"));
  expect(await api.collection.cards(new AbortController().signal)).toHaveLength(
    2,
  );
  await go(href.comic("namsan"), href.comic("namsan"));
  await submit("g2", "r3", "win");
  await go(paths.ending, paths.ending);
  await go(paths.share, paths.share);
  await router.navigate(href.result("other"));
  expect(router.state.errors?.app).toHaveProperty("status", 404);
  router.dispose();
});
