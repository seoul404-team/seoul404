import { progress, useGameStore } from "../../progress";

// 도장과 만화는 전체 공개 상태로 보여 주되 다음 게임과 엔딩은 실제 성공 기록으로 정한다.
export function useRewardProgress() {
  const store = useGameStore();
  const played = store.openAll
    ? progress({ ...store.state, best: store.actualBest }, true)
    : store;
  return { store, played };
}
