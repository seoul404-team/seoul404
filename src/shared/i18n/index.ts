// Keep the original stored language names compatible with existing guest profiles.
export const languages = ["한국어", "English", "日本語", "中文"] as const;
export type Language = (typeof languages)[number];
export type Localized<T> = Record<Language, T>;

export function languageKey(value: string): Language {
  return languages.find((name) => name === value) ?? "한국어";
}

export const common = {
  한국어: { lang: "ko", back: "뒤로", save: "저장", menu: "주 메뉴", connect: (name: string) => name + "로 연결하기" },
  English: { lang: "en", back: "Back", save: "Save", menu: "Main menu", connect: (name: string) => "Link with " + name },
  日本語: { lang: "ja", back: "戻る", save: "保存", menu: "メインメニュー", connect: (name: string) => name + "と連携" },
  中文: { lang: "zh-Hans", back: "返回", save: "保存", menu: "主菜单", connect: (name: string) => "关联 " + name },
} satisfies Localized<{ lang: string; back: string; save: string; menu: string; connect: (name: string) => string }>;
