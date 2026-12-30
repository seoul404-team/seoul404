import "./keyboardGuide.scss";
import { createPortal } from "react-dom";
import { useLanguage } from "../../progress";
import { gameCopy } from "../data/copy";

export type Controls = { title: string; text: string; keys: [key: string, action: string][] };

const short = (value: unknown): value is string => typeof value === "string" && value.length <= 80;

export function validControls(value: Partial<Controls>): value is Controls {
  return short(value.title) && short(value.text) && Array.isArray(value.keys) && value.keys.length <= 8 &&
    value.keys.every((row) => Array.isArray(row) && row.length === 2 && row.every(short));
}

// 게임 화면 틀 안에는 자리가 없으므로 body에 붙여 바깥 오른쪽 여백에 놓는다.
export function KeyboardGuide({ title, text, keys }: Controls) {
  const { t, lang } = gameCopy(useLanguage());
  return createPortal(
    <aside className="ga-keys" lang={lang} aria-label={t("keys")}>
      <div>
        <h2>{t("keysTitle")}</h2>
        <strong>{title}</strong>
        <p>{text}</p>
        <ul>
          {keys.map(([key, action]) => (
            <li key={key}>
              <kbd>{key}</kbd>
              {action}
            </li>
          ))}
        </ul>
      </div>
    </aside>,
    document.body,
  );
}
