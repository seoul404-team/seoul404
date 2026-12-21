import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { Social } from "../../onboarding";
import { useGameStore } from "../../progress";

export function Account() {
  const { state, update } = useGameStore();
  return (
    <div className="pr-settings pr-account">
      <Header title="계정 연결" back={paths.my} />
      <div className="pr-status">
        <strong>
          {state.linked ? state.linked + " 계정 연결 체험 중" : "지금은 게스트로 쓰고 있어요"}
        </strong>
        <p>이 기기에만 기록이 남아 있어요</p>
      </div>
      {state.linked ? (
        <button className="v-btn light" onClick={() => update({ linked: "" })}>
          연결 해제
        </button>
      ) : (
        <Social />
      )}
    </div>
  );
}
