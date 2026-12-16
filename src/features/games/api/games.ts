import type { Game, Run } from "../model/run";
export interface GamesApi {
  game(id: string, signal: AbortSignal): Promise<Game | null>;
  run(id: string, signal: AbortSignal): Promise<Run | null>;
  // 데모 전용 입력입니다. 실제 연동에서는 서버가 검증한 결과를 반환합니다.
  submit(
    input: { gameId: string; runId: string; success: boolean },
    signal: AbortSignal,
  ): Promise<Run>;
}
