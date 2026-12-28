import { useGameStore } from "../../features/progress";
import { languageKey } from "../../shared/i18n";
import { paths } from "../../shared/navigation/paths";
import { ErrorScreen } from "../../shared/ui/Missing";

// 미등록 주소만 담당한다. 앱 실행 오류나 만료된 기록을 404로 표시하지 않는다.
export function NotFound() {
  const { state } = useGameStore();
  const home = state.onboarded ? paths.discover : "/";
  return <ErrorScreen kind="path" language={languageKey(state.language)} home={home} />;
}
