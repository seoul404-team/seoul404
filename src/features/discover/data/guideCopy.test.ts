import { expect, it } from "vitest";
import { guides } from "./guides";
import { guideCopy } from "./guideCopy";

it.each(["English", "日本語", "中文"])("translates every guide and step in %s", language => {
  const { tr } = guideCopy(language);
  for (const guide of guides) {
    for (const text of [guide.label, guide.title, guide.type, guide.tip, ...guide.steps.flat()]) {
      expect(tr(text)).not.toMatch(/[가-힣]/);
      expect(guideCopy("한국어").tr(text)).toBe(text);
    }
  }
});
