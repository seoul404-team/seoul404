import { useEffect, useState } from "react";
import { useLocation, useRouteError } from "react-router";
import { useGameStore } from "../../features/progress";
import { common, languageKey } from "../../shared/i18n";
import { ScreenLoadError } from "../../shared/navigation/screen";
import { ChineseRest } from "../../shared/fonts/ChineseRest";
import { ErrorScreen } from "../../shared/ui/Missing";

function entryScript(page: Document) {
  return page.querySelector('script[type="module"][src]')?.getAttribute("src");
}

// 이전 배포의 화면 파일이 사라졌을 때만 현재 주소를 새 문서로 다시 연다.
export async function hasNewBuild(signal: AbortSignal) {
  const current = entryScript(document);
  if (!current) return false;
  const response = await fetch("/", { cache: "no-store", signal });
  if (!response.ok) return false;
  const latest = entryScript(new DOMParser().parseFromString(await response.text(), "text/html"));
  return !!latest && latest !== current;
}

const recoveryKey = "seoul404:screen-recovery";

// WebKit은 실패한 모듈의 HTML 응답도 새로고침 뒤에 재사용할 수 있다.
// 실패한 로딩 구간에 요청한 앱 파일만 본문 없이 재검증한다.
function revalidateModules(startedAt: number, signal: AbortSignal) {
  const assets = new Set<string>();
  for (const entry of performance.getEntriesByType?.("resource") ?? []) {
    if (entry.startTime < startedAt || !entry.name.startsWith(location.origin + "/assets/")) continue;
    if (/\.(js|css)$/.test(entry.name)) assets.add(entry.name);
  }
  for (const url of assets) {
    void fetch(url, { method: "HEAD", cache: "reload", signal }).catch(() => {});
  }
}

function reloadScreen(automatic: boolean) {
  try {
    window.sessionStorage.setItem(recoveryKey, window.location.href);
  } catch {
    // 복구 표시를 저장할 수 없으면 직접 누른 재시도만 허용한다.
    if (automatic) return false;
  }
  window.location.reload();
  return true;
}

// 새 문서에서도 같은 화면이 실패하면 자동으로 다시 열지 않는다.
export function recoveringScreen() {
  try {
    const target = window.sessionStorage.getItem(recoveryKey);
    window.sessionStorage.removeItem(recoveryKey);
    return target === window.location.href;
  } catch {
    return false;
  }
}

export function RouteError({ recovered }: { recovered?: string }) {
  const error = useRouteError();
  const { key } = useLocation();
  const { state } = useGameStore();
  const language = languageKey(state.language);
  const canCheck = key !== recovered && error instanceof ScreenLoadError;
  const [checking, setChecking] = useState(canCheck);

  useEffect(() => {
    if (!(error instanceof ScreenLoadError)) return;
    const controller = new AbortController();
    revalidateModules(error.startedAt, controller.signal);
    if (!canCheck) return () => controller.abort();
    const timer = window.setTimeout(() => {
      controller.abort();
      setChecking(false);
    }, 3000);
    void hasNewBuild(controller.signal).then(updated => {
      if (controller.signal.aborted) return;
      if (!updated || !reloadScreen(true)) setChecking(false);
    }).catch(() => {
      if (!controller.signal.aborted) setChecking(false);
    }).finally(() => window.clearTimeout(timer));
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [canCheck, error]);

  // 루트 오류 경계에서는 Shell도 교체되므로 앱의 공통 프레임을 유지한다.
  return (
    <div className="app-shell" lang={common[language].lang}>
      <ChineseRest lang={common[language].lang} />
      <main className="viewport">
        {checking
          ? <div role="status" aria-busy="true" />
          : <ErrorScreen kind="load" home={state.onboarded ? undefined : "/"} language={language} onRetry={() => reloadScreen(false)} />}
      </main>
    </div>
  );
}
