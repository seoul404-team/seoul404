import type { GameCode } from "../../games";

export type Score = { stars: number; score: number; unit: string };

export type Placement = { x: number; y: number; direction: number };
export type Room = { popoDirection: number; props: Record<string, Placement> };

export type Run = Score & {
  id: string;
  code: GameCode;
  first: boolean;
  delta: number;
  total: number;
  chapterClear: boolean;
  complete: boolean;
  record: boolean;
};

export const groupShapes = ["paw", "heart", "fish", "cat", "yarn"] as const;
export type SaveGroup = { id: string; name: string; memo: string; shape: typeof groupShapes[number] };

export type Film = "intro" | "ending";

export type State = {
  saveGroups?: SaveGroup[];
  savedIn?: Record<string, string>;
  trip?: { start: string; end: string };
  viewedChapters?: number[];
  // 맵에서 본 동네별 대사와 컷씬. 진행에는 영향을 주지 않고 말풍선 색과 자동 재생에만 쓴다.
  talked?: number[];
  watched?: number[];
  films?: Film[];
  // 끝까지 보거나 건너뛴 게임 안내. 다시 들어가도 자동으로 띄우지 않는다.
  guided?: string[];
  best: Record<string, number>;
  plays: Record<string, number>;
  highs: Record<string, number>;
  saved: string[];
  nickname: string;
  nicknameEdited?: boolean;
  color: number;
  // 프로필 배경 id 또는 이 기기에서 줄인 사진. 없으면 흰색이다.
  background?: string;
  language: string;
  country: string;
  sound: boolean;
  location: boolean;
  linked: string;
  equipped: string[];
  room?: Room;
  started: string;
  onboarded: boolean;
  gift: boolean;
  welcomeStep?: "language" | "story" | "guest" | "gift" | "discover" | "guides" | "base" | "my" | "collection";
  runs: Run[];
};
