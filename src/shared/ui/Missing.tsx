import { Link, useNavigate, useNavigationType, useOutletContext } from "react-router";
import { common, languageKey, type Language, type Localized } from "../i18n";
import { paths } from "../navigation/paths";

type Copy = { path: string; content: string; load: string; retry: string; home: string; map: string; back: string; pathHint: string; loadHint: string };
const messages = {
  한국어: {
    path: "여긴 어디냥?", content: "해당 정보를 찾을 수 없어요", load: "화면을 불러오지 못했어요",
    retry: "다시 시도", map: "서울 지도로", home: "홈으로", back: "이전 화면으로", pathHint: "찾으시는 페이지가 없어요.", loadHint: "잠시 후 다시 시도해 주세요.",
  },
  English: {
    path: "Where are we, meow?", content: "Content not found", load: "Couldn’t load this screen",
    retry: "Try again", map: "Go to the Seoul map", home: "Home", back: "Go back", pathHint: "We couldn’t find that page.", loadHint: "Please try again in a moment.",
  },
  日本語: {
    path: "ここはどこかにゃ？", content: "情報が見つかりません", load: "画面を読み込めませんでした",
    retry: "再試行", map: "ソウルの地図へ", home: "ホームへ", back: "前の画面へ", pathHint: "お探しのページが見つかりません。", loadHint: "少し待ってからもう一度お試しください。",
  },
  中文: {
    path: "这是哪里喵？", content: "找不到该内容", load: "无法加载此页面",
    retry: "重试", map: "前往首尔地图", home: "返回首页", back: "返回上一页", pathHint: "找不到你要访问的页面。", loadHint: "请稍后重试。",
  },
} satisfies Localized<Copy>;

type ErrorScreenProps = { language: Language; home?: string } & (
  | { kind: "path" | "content" }
  | { kind: "load"; onRetry: () => void }
);

export function ErrorScreen(props: ErrorScreenProps) {
  const copy = messages[props.language];
  const navigate = useNavigate();
  const navigation = useNavigationType();
  const canGoBack = props.kind === "path" && (navigation === "PUSH" || window.history.state?.idx > 0);
  const secondaryHome = canGoBack || props.kind === "load";
  return (
    <div className="v-missing" data-kind={props.kind} lang={common[props.language].lang}>
      <div className="v-missing-message">
        {props.kind === "path" && <strong>404</strong>}
        <div className="v-missing-popo">
          <img src="/v8/popo-not-found.png" alt="" width={120} height={96} data-node-id="3500:90523" />
        </div>
        <h1>{copy[props.kind]}</h1>
        {props.kind !== "content" && <p>{props.kind === "path" ? copy.pathHint : copy.loadHint}</p>}
      </div>
      <div className="v-missing-actions">
        {canGoBack && (
          <button type="button" className="v-btn" onClick={() => navigate(-1)}>{copy.back}</button>
        )}
        {props.kind === "load" && (
          <button type="button" className="v-btn" onClick={props.onRetry}>{copy.retry}</button>
        )}
        <Link className={secondaryHome ? "v-btn light" : "v-btn"} to={props.home ?? paths.discover} replace>
          {props.kind === "content" ? copy.map : copy.home}
        </Link>
      </div>
    </div>
  );
}

export function Missing() {
  const language = useOutletContext<string | null>();
  return <ErrorScreen kind="content" language={languageKey(language ?? "한국어")} />;
}
