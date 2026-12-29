import { expect, it, vi } from "vitest";
import { displayNickname, guestName } from "./guestName";

it("자동 닉네임 700개 조합을 모두 번역하고 직접 정한 이름을 보존한다", () => {
  const random = vi.spyOn(Math, "random");
  try {
    for (let i = 0; i < 700; i++) {
      random.mockReturnValue((i + 0.5) / 700 * 0.6);
      const nickname = guestName();
      expect(displayNickname({ nickname, language: "한국어" })).toBe(nickname);
      for (const language of ["English", "日本語", "中文"]) {
        expect(displayNickname({ nickname, language })).not.toMatch(/[가-힣]/);
        expect(displayNickname({ nickname, language, nicknameEdited: true })).toBe(nickname);
      }
    }
  } finally {
    random.mockRestore();
  }
});

it("일반·밈·세계관을 60/30/10으로 뽑고 새 이름도 언어별로 표시한다", () => {
  const random = vi.spyOn(Math, "random");
  try {
    const names = new Set<string>();
    for (const [start, share, count] of [[0.6, 0.3, 9], [0.9, 0.1, 4]]) {
      const group = new Set<string>();
      for (let i = 0; i < count; i++) {
        random.mockReturnValue(start + share * (i + 0.5) / count);
        const nickname = guestName();
        expect(nickname.length).toBeLessThanOrEqual(12);
        for (const language of ["English", "日本語", "中文"]) {
          expect(displayNickname({ nickname, language })).not.toMatch(/[가-힣]/);
          expect(displayNickname({ nickname, language, nicknameEdited: true })).toBe(nickname);
        }
        group.add(nickname);
        names.add(nickname);
      }
      expect(group.size).toBe(count);
    }
    expect(names.size).toBe(13);
    random.mockReturnValue(0.6);
    expect(guestName()).toBe("무념무냥");
    random.mockReturnValue(0.9);
    expect(guestName()).toBe("와이파이 잃은 포포");
  } finally {
    random.mockRestore();
  }
});
