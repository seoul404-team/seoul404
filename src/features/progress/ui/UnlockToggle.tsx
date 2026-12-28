import "./unlockToggle.scss";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { setOpenAll, useGameStore } from "../store";

// 앱 화면 틀 안에는 자리가 없으므로 body에 붙여 바깥 오른쪽 위 여백에 놓는다.
export function UnlockToggle() {
  const { openAll } = useGameStore();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  function toggle() {
    // 켠 동안 한 게임의 결과는 끄면 사라지므로 결과 화면에 남지 않게 한다.
    if (openAll && pathname.startsWith("/runs/")) navigate(paths.exploration, { replace: true });
    setOpenAll(!openAll);
  }
  return createPortal(
    <aside className="unlock-toggle" aria-label="전부 열기">
      {/* 누를 때 포커스를 가져오지 않아야 게임 키보드 조작이 이어진다. */}
      <button type="button" role="switch" aria-checked={openAll} onMouseDown={(e) => e.preventDefault()} onClick={toggle}>
        전부 열기
        <i aria-hidden="true" />
      </button>
      <p>{openAll ? "모두 열어 뒀어요. 지금 하는 게임은 기록에 남지 않아요." : "내가 깬 만큼만 열려 있어요."}</p>
    </aside>,
    document.body,
  );
}
