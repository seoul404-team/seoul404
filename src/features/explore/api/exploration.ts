export type Chapter = {
  id: string;
  name: string;
  cleared: boolean;
  open: boolean;
  games: { id: string; name: string }[];
};
export interface ExplorationApi {
  chapters(signal: AbortSignal): Promise<Chapter[]>;
}
