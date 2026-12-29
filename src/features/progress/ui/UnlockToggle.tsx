import "./unlockToggle.scss";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { common, languageKey, languages } from "../../../shared/i18n";
import { setOpenAll, useGameStore } from "../store";

// 한국어, 영어, 일본어, 중국어 순서
const text = {
  view: ["보기 모드", "View mode", "表示モード", "查看模式"],
  free: ["자유 모드", "Free mode", "フリーモード", "自由模式"],
  explore: ["탐사 모드", "Explore mode", "探査モード", "探索模式"],
  freeHint: ["게임부터 아이템까지 다 열렸어요.", "All games and items are open.", "ゲームもアイテムもすべて開放中です。", "所有游戏和物品均已解锁。"],
  freeOff: ["끄면 내 기록으로 돌아가요.", "Turn it off to return to your progress.", "オフにすると自分の記録に戻ります。", "关闭后恢复你的进度。"],
  exploreHint: ["게임을 깰 때마다 새로운 게 열려요.", "Clear games to unlock new things.", "ゲームをクリアするたびに新しいものが開放されます。", "每通关一个游戏都会解锁新内容。"],
  exploreOn: ["켜면 전부 볼 수 있어요.", "Turn it on to see everything.", "オンにするとすべて見られます。", "开启后可查看全部内容。"],
} as const;

// 앱 화면 틀 안에는 자리가 없으므로 body에 붙여 바깥 오른쪽 위 여백에 놓는다.
export function UnlockToggle() {
  const { openAll, state } = useGameStore();
  const language = languageKey(state.language);
  const t = (id: keyof typeof text) => text[id][languages.indexOf(language)];
  const { pathname } = useLocation();
  const navigate = useNavigate();
  function toggle() {
    // 켠 동안 한 게임의 결과는 끄면 사라지므로 결과 화면에 남지 않게 한다.
    if (openAll && pathname.startsWith("/runs/")) navigate(paths.exploration, { replace: true });
    setOpenAll(!openAll);
  }
  return createPortal(
    <aside className="unlock-toggle" lang={common[language].lang} aria-label={t("view")}>
      {/* 누를 때 포커스를 가져오지 않아야 게임 키보드 조작이 이어진다. */}
      {/* 보이는 제목은 지금 모드이고, 읽어 주는 이름은 켜고 끄는 대상이라 바뀌지 않는다. */}
      <button type="button" role="switch" aria-label={t("free")} aria-checked={openAll} onMouseDown={(e) => e.preventDefault()} onClick={toggle}>
        {t(openAll ? "free" : "explore")}
        <i aria-hidden="true" />
      </button>
      <p>
        {t(openAll ? "freeHint" : "exploreHint")}
        <br />
        {t(openAll ? "freeOff" : "exploreOn")}
      </p>
    </aside>,
    document.body,
  );
}
