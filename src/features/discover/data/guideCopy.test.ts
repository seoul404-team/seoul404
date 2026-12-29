import { expect, it } from "vitest";
import { sources } from "./guideSources";
import { guides } from "./guides";
import { guideCopy } from "./guideCopy";

it.each(["English", "日本語", "中文"])("translates every guide and step in %s", language => {
  const { tr } = guideCopy(language);
  for (const guide of guides) {
    for (const text of [guide.label, guide.title, guide.type, guide.tip, guide.phrase, ...guide.steps.flat()]) {
      if (!text) continue;
      expect(tr(text)).toBeTruthy();
      expect(tr(text)).not.toMatch(/[가-힣]/);
      expect(guideCopy("한국어").tr(text)).toBe(text);
    }
  }
});

it("각 분류 10개, 고유 주소 50개, 3단계 이상의 절차와 공식 출처를 제공한다", () => {
  const art = import.meta.glob("/public/v8/confirmed/guide-*.webp");
  expect(guides).toHaveLength(50);
  expect(new Set(guides.map(g => g.id)).size).toBe(50);
  for (const type of ["교통", "식당", "쇼핑·결제", "생활", "긴급"]) {
    expect(guides.filter(g => g.type === type)).toHaveLength(10);
  }
  for (const guide of guides) {
    expect(guide.steps.length).toBeGreaterThanOrEqual(3);
    expect(guide.sources.length).toBeGreaterThan(0);
    for (const key of guide.sources) expect(sources[key]).toMatch(/^https:/);
    expect(guide.images.length).toBeGreaterThan(0);
    for (const step of guide.images) {
      expect(guide.steps[step - 1]).toBeDefined();
      expect(art["/public/v8/confirmed/guide-" + guide.id + "-" + step + ".webp"]).toBeDefined();
    }
    if (["restroom", "topup", "lost", "pharmacy"].includes(guide.id)) {
      expect(guide.images).toEqual(guide.steps.map((_, i) => i + 1));
    }
  }
  const bus = guides.find(g => g.id === "bus")!;
  expect(bus.steps[5][1]).toContain("같은 카드");
  expect(bus.tip).toContain("하차 태그");
});
