import { useCallback } from "react";
import { useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { games } from "../../games";
import { useGameStore } from "../../progress";
import { type Place } from "../data/catalog";
import { findPlace } from "../model/place";

// 일부 공개 장소(후암동 108계단)도 게임 보상으로 발견할 수 있다.
const rewardCodes = new Map(games.map((game) => [findPlace(game)?.id, game.code]));

export function useTravel() {
  const { state, update, cleared } = useGameStore();
  const navigate = useNavigate();
  const saved = (id: string) => state.saved.includes(id);
  const toggle = (id: string) =>
    update({
      saved: saved(id) ? state.saved.filter((key) => key !== id) : [...state.saved, id],
    });
  const locked = (p: Place) => !!p.game && !cleared(p.game);
  // 공개 장소는 정보 화면을 열었을 때, 숨은 명소는 연결된 게임을 깼을 때 발견한다.
  // 지도 미리 보기, 목록 노출, 저장 여부는 발견 기록과 무관하다.
  const discovered = (p: Place) => {
    if (p.game) return cleared(p.game);
    const reward = rewardCodes.get(p.id);
    return !!state.discovered?.includes(p.id) || (!!reward && cleared(reward));
  };
  const countDiscovered = (list: readonly Place[]) =>
    new Set(list.filter(discovered).map((p) => p.id)).size;
  const visit = useCallback(
    (p: Place) => {
      if (p.game || state.discovered?.includes(p.id)) return;
      update({ discovered: [...(state.discovered ?? []), p.id] });
    },
    [state.discovered, update],
  );
  const back = () =>
    window.history.state?.idx > 0 ? navigate(-1) : navigate(paths.discover, { replace: true });
  return { saved, toggle, locked, discovered, countDiscovered, visit, back };
}
