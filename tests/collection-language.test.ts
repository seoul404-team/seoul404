import { expect, it } from "vitest";
import { welcomeCopy } from "../src/features/onboarding/model/copy";
import { bookCopy } from "../src/features/collection/data/copy";
import { achievements } from "../src/features/collection/model/achievements";
import { discoveryCopy } from "../src/shared/i18n/discovery";
import { cards, placeOf, title } from "../src/features/collection/model/cards";

it.each(["English", "日本語", "中文"])("keeps the same rewards and navigation in %s", (language) => {
  const { discover, guides, base, my } = welcomeCopy(language).tabs;
  expect([discover, guides, base, my]).toEqual(["Find", "Guide", "Base", "MY"]);
  const { local } = bookCopy(language);
  const { tr } = discoveryCopy(language);
  for (const card of cards) {
    expect(card.spot ? tr(title(card)) + tr(placeOf(card)!.hint) : local(title(card))).not.toMatch(/[가-힣]/);
  }
  const progress = { highs: {}, plays: {}, best: { "1-1": 3 }, stars: 3, cleared: (id: string) => id === "1-1", canPlay: () => true };
  const translated = achievements(progress, language);
  expect(translated.map(a => a.earned)).toEqual(achievements(progress).map(a => a.earned));
  for (const a of translated) expect(a.title + a.detail).not.toMatch(/[가-힣]/);
});
