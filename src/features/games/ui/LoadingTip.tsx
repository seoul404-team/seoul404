import { useEffect, useState } from "react";
import { languageKey, languages } from "../../../shared/i18n";
import { LoadingPopo } from "./LoadingPopo";
import { gameCopy } from "../data/copy";
import type { LoadingTip as Tip } from "../data/loadingTips";
import { drawLoadingTip } from "../model/loadingTips";

export function LoadingTip({ language }: { language: string }) {
  const { t, lang } = gameCopy(language);
  const [tip, setTip] = useState<Tip>();
  useEffect(() => {
    // 빠른 로딩이나 백그라운드 탭에서 보지 못한 팁은 소진하지 않는다.
    const show = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", show);
      setTip(drawLoadingTip());
    };
    const timer = window.setTimeout(() => {
      if (document.hidden) document.addEventListener("visibilitychange", show);
      else show();
    }, 800);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", show);
    };
  }, []);

  return (
    <div role="status" lang={lang} className="ga-loading" data-node-id="3188:14254">
      {tip && (
        <>
          <span data-pose={tip.pose} aria-hidden="true">
            <LoadingPopo pose={tip.pose} color={tip.color} />
          </span>
          <strong>{t("didYouKnow")}</strong>
          <p>{tip.text[languages.indexOf(languageKey(language))]}</p>
        </>
      )}
    </div>
  );
}
