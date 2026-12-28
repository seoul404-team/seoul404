import { Link, useOutletContext } from "react-router";
import { common, languageKey, type Language, type Localized } from "../i18n";
import { paths } from "../navigation/paths";

type Copy = { path: string; content: string; load: string; retry: string; home: string };
const messages = {
  한국어: {
    path: "잘못된 경로예요", content: "해당 정보를 찾을 수 없어요", load: "화면을 불러오지 못했어요",
    retry: "다시 시도", home: "서울 지도로",
  },
  English: {
    path: "Page not found", content: "Content not found", load: "Couldn’t load this screen",
    retry: "Try again", home: "Go to the Seoul map",
  },
  日本語: {
    path: "ページが見つかりません", content: "情報が見つかりません", load: "画面を読み込めませんでした",
    retry: "再試行", home: "ソウルの地図へ",
  },
  中文: {
    path: "找不到该页面", content: "找不到该内容", load: "无法加载此页面",
    retry: "重试", home: "前往首尔地图",
  },
} satisfies Localized<Copy>;

type ErrorScreenProps = { language: Language; home?: string } & (
  | { kind: "path" | "content" }
  | { kind: "load"; onRetry: () => void }
);

export function ErrorScreen(props: ErrorScreenProps) {
  const copy = messages[props.language];
  return (
    <div className="v-missing" lang={common[props.language].lang}>
      <img src="/v8/popo-not-found.png" alt="" width={120} height={96} data-node-id="3500:90523" />
      {props.kind === "path" && <strong>404</strong>}
      <h1>{copy[props.kind]}</h1>
      {props.kind === "load" && (
        <button type="button" className="v-btn" onClick={props.onRetry}>{copy.retry}</button>
      )}
      <Link className={props.kind === "load" ? "v-btn light" : "v-btn"} to={props.home ?? paths.discover} replace>
        {copy.home}
      </Link>
    </div>
  );
}

export function Missing() {
  const language = useOutletContext<string | null>();
  return <ErrorScreen kind="content" language={languageKey(language ?? "한국어")} />;
}
