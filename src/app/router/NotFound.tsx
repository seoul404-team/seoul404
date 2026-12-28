import { Link } from "react-router";
import { useGameStore } from "../../features/progress";
import { common, languageKey, type Localized } from "../../shared/i18n";
import { paths } from "../../shared/navigation/paths";

const messages = {
  한국어: { title: "잘못된 경로예요", action: "서울 지도로" },
  English: { title: "Page not found", action: "Go to the Seoul map" },
  日本語: { title: "ページが見つかりません", action: "ソウルの地図へ" },
  中文: { title: "找不到该页面", action: "前往首尔地图" },
} satisfies Localized<{ title: string; action: string }>;

// 미등록 주소만 담당한다. 앱 실행 오류나 만료된 기록을 404로 표시하지 않는다.
export function NotFound() {
  const { state } = useGameStore();
  const language = languageKey(state.language);
  const { title, action } = messages[language];
  return (
    <div className="v-missing" lang={common[language].lang}>
      <img src="/v8/popo-not-found.png" alt="" width={120} height={96} data-node-id="3500:90523" />
      <strong>404</strong>
      <h1>{title}</h1>
      <Link className="v-btn" to={state.onboarded ? paths.discover : "/"} replace>
        {action}
      </Link>
    </div>
  );
}
