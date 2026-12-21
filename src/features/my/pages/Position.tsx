import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";
import { Switch } from "../ui/Switch";

export function Position() {
  const { state, update } = useGameStore();
  return (
    <div className="pr-settings pr-position">
      <Header title="위치" back={paths.my} />
      <div className="pr-location">
        <strong>위치</strong>
        <Switch
          title="위치"
          checked={state.location}
          toggle={() => update({ location: !state.location })}
        />
        <p>서울 지도에서 내 위치 보기</p>
      </div>
    </div>
  );
}
