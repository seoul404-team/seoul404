export type Landing = "/discover" | "/base";
export interface SessionApi {
  // null이면 첫 안내가 아직 끝나지 않았습니다.
  landing(signal: AbortSignal): Promise<Landing | null>;
  complete(landing: Landing, signal: AbortSignal): Promise<void>;
}
