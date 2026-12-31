import type { GameCode } from "../../games";

export type Score = { stars: number; score: number; unit: string };
// feats: 리캡에 쓰는 횟수(밟은 비둘기 등). 판마다 남기지 않고 게임별로 더하기만 한다.
export type Outcome = Score & { feats?: number };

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

export const groupShapes = ["paw", "star", "heart", "fish", "cat", "yarn"] as const;
export type SaveGroup = { id: string; name: string; memo: string; shape: typeof groupShapes[number] };

export type Film = "intro" | "ending";

export type State = {
  saveGroups?: SaveGroup[];
  savedIn?: Record<string, string>;
  // 한 장소를 여러 그룹에 저장했을 때 savedIn의 그룹을 뺀 나머지.
  savedAlso?: Record<string, string[]>;
  // 지운 기본 그룹. 이름이나 모양을 고친 기본 그룹은 saveGroups에 같은 id로 둔다.
  removedGroups?: string[];
  trip?: { start: string; end: string };
  viewedChapters?: number[];
  // 맵에서 본 동네별 대사와 컷씬. 진행에는 영향을 주지 않고 말풍선 색과 자동 재생에만 쓴다.
  talked?: number[];
  watched?: number[];
  films?: Film[];
  // 끝까지 보거나 건너뛴 게임 안내. 다시 들어가도 자동으로 띄우지 않는다. "map"은 맵을 위로 올려 본 기록이다.
  guided?: string[];
  best: Record<string, number>;
  plays: Record<string, number>;
  highs: Record<string, number>;
  feats?: Record<string, number>;
  // 동네의 게임을 처음 다 깬 날(YYYY-MM-DD). 날짜를 남기기 전에 받은 스탬프에는 없다.
  stampDays?: Record<string, string>;
  saved: string[];
  nickname: string;
  nicknameEdited?: boolean;
  color: number;
  // 포포네컷을 공유하고 히든 컬러를 받았는지
  hiddenColor?: boolean;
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
