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
    <aside className="unlock-toggle" aria-label="보기 모드">
      {/* 누를 때 포커스를 가져오지 않아야 게임 키보드 조작이 이어진다. */}
      {/* 보이는 제목은 지금 모드이고, 읽어 주는 이름은 켜고 끄는 대상이라 바뀌지 않는다. */}
      <button type="button" role="switch" aria-label="자유 모드" aria-checked={openAll} onMouseDown={(e) => e.preventDefault()} onClick={toggle}>
        {openAll ? "자유 모드" : "탐사 모드"}
        <i aria-hidden="true" />
      </button>
      <p>
        {openAll ? "게임부터 아이템까지 다 열렸어요." : "게임을 깰 때마다 새로운 게 열려요."}
        <br />
        {openAll ? "끄면 내 기록으로 돌아가요." : "켜면 전부 볼 수 있어요."}
      </p>
    </aside>,
    document.body,
  );
}
