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

export type State = {
  trip?: { start: string; end: string };
  viewedChapters?: number[];
  best: Record<string, number>;
  plays: Record<string, number>;
  highs: Record<string, number>;
  saved: string[];
  discovered?: string[];
  nickname: string;
  nicknameEdited?: boolean;
  color: number;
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
  welcomeStep?: "language" | "story" | "guest" | "gift" | "discover" | "base" | "collection";
  recentSearches?: string[];
  runs: Run[];
};
