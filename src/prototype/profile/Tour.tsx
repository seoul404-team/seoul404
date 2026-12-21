import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { useGameStore } from "../store";

// Figma 3455:46897 · 46946 · 47293. 실제 화면을 투어의 배경으로 사용합니다.
const steps = [
  {
    path: paths.discover,
    title: "여기는 발견이야!",
    text: "서울이 한눈에 보이지? 동네를 누르면 가볼 곳이 나와!",
  },
  {
    path: paths.base,
    title: "여기가 내 기지야!",
    text: "같이 꾸며볼래? 게임을 깨면 카드도 받고, 방도 꾸밀 수 있어!",
  },
  {
    path: paths.collection,
    title: "나랑 같이 서울을 모아보자!",
    text: "게임을 깨면 장소 카드랑 물건 카드를 줘",
  },
];

export function WelcomeTour() {
  const { update } = useGameStore();
  const { state, pathname } = useLocation();
  const navigate = useNavigate();
  const pane = useRef<HTMLDialogElement>(null);
  const index = steps.findIndex((step) => step.path === pathname);
  const visible = state?.welcomeTour === true && index >= 0;
  useEffect(() => {
    const dialog = pane.current;
    if (!dialog || !visible) return;
    dialog.showModal();
    return () => dialog.close();
  }, [index, visible]);
  if (!visible) return null;

  const step = steps[index];
  const finish = () => {
    update({ onboarded: true });
    navigate(paths.discover, { replace: true });
  };
  function advance() {
    const next = steps[index + 1];
    if (next) navigate(next.path, { replace: true, state: { welcomeTour: true } });
    else finish();
  }
  return (
    <dialog ref={pane} className="pr-tour" onCancel={finish} aria-label="포포의 첫 안내">
      <button className="pr-skip" onClick={finish}>
        SKIP
      </button>
      <button type="button" className="pr-bubble" onClick={advance}>
        <span>포포</span>
        <span>
          {index + 1} / {steps.length}
        </span>
        <strong>{step.title}</strong>
        <span>{step.text}</span>
      </button>
    </dialog>
  );
}
