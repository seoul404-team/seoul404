import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { games } from "../../games";
import { RecoveryBoard } from "../ui/RecoveryBoard";
import { useRecovery } from "../hooks/useRecovery";

export function Recovery() {
  const { name, percent, finished, completed, pendingChapter, hint, action, resume } = useRecovery();
  return (
    <div className="rm-recovery">
      <Header title="서울 데이터 복구" back={paths.base} />
      <strong>{percent}%</strong>
      <p>
        게임 {games.length}개 중 {completed}개를 깼어요
      </p>
      <RecoveryBoard />
      <section>
        <b>{finished ? hint : name}</b>
        <p>
          {finished
            ? "여행의 마지막 이야기를 만나 보세요"
            : pendingChapter
              ? hint
              : "이 게임을 깨면 별이 켜지고 회로가 이어져요"}
        </p>
      </section>
      <Link className="v-btn" {...resume}>
        {action ?? "게임하러 가기"}
      </Link>
    </div>
  );
}
