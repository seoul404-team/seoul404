export const tourPages = ["discover", "guides", "base", "collection"] as const;
export type TourPage = (typeof tourPages)[number];

type Step = {
  id: "search" | "pins" | "sheet" | "guides" | "customize" | "recovery" | "stars" | "play" | "cards" | "achievements";
  page: TourPage;
  // 화면에서 밝게 남길 요소의 data-tour 값. 화면에 없는 요소는 건너뛴다.
  targets: string[];
  // 요소 둘레에 더 보여 줄 여백.
  pad?: number;
  // 안내하는 동안 시트나 탭을 열어 두는 화면 상태.
  view?: { expanded?: boolean; achievements?: boolean };
};

export const tourSteps: Step[] = [
  { id: "search", page: "discover", targets: ["search"] },
  { id: "pins", page: "discover", targets: ["place", "secret"], pad: 10 },
  { id: "sheet", page: "discover", targets: ["sheet"], view: { expanded: true } },
  { id: "guides", page: "guides", targets: ["guide-picks", "guide-item"], pad: 4 },
  { id: "customize", page: "base", targets: ["customize"] },
  { id: "recovery", page: "base", targets: ["recovery"] },
  { id: "stars", page: "base", targets: ["stars"] },
  { id: "play", page: "base", targets: ["play"] },
  { id: "cards", page: "collection", targets: ["card-place", "card-item"], pad: 4 },
  { id: "achievements", page: "collection", targets: ["achievements-tab", "achievements"], pad: 4, view: { achievements: true } },
];

export type TourCopy = Record<Step["id"], [title: string, text: string]>;
