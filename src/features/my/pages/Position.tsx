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
        <strong>내 위치 안내 생략</strong>
        <Switch
          title="내 위치 안내 생략"
          checked={state.location}
          toggle={() => update({ location: !state.location })}
        />
        <p>내 위치를 누르면 바로 한 번 확인해요. 기기와 브라우저의 위치 권한은 별도로 필요해요.</p>
      </div>
    </div>
  );
}
