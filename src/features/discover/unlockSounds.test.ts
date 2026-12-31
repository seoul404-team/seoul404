import { expect, it } from "vitest";
import { leaveSounds, skipUnlockSounds, unlockSounds } from "./data/unlockSounds";
import { popoBeats } from "./hooks/usePopoReturn";
import { unlockBeats } from "./hooks/useUnlockScene";

it("숨은 명소 소리는 카드가 움직이고 핀에 닿는 순간에 나고, 닫는 소리는 움직임 안에서 끝난다", () => {
  const fly = unlockBeats.hold / 1000, land = fly + unlockBeats.drop / 1000;
  expect(unlockSounds[0].at).toBe(fly);
  expect(unlockSounds.filter(({ at }) => at === land)).toHaveLength(2);
  for (const { at } of skipUnlockSounds) expect(at).toBeLessThan(0.5);
  for (const { at, length } of leaveSounds) expect(at + length).toBeLessThanOrEqual((popoBeats.hide + popoBeats.rise) / 1000);
});
