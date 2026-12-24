import { common, languageKey } from "../../../shared/i18n";
import { useState } from "react";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";
import { languages, welcomeCopy } from "../model/copy";

export function Language({ next }: { next?: () => void }) {
  const { state, update } = useGameStore();
  const [choice, choose] = useState(state.language);
  const copy = welcomeCopy(choice);
  return (
    <div lang={copy.lang} className={next ? "pr-welcome pr-lang" : "pr-settings pr-lang"} data-node-id={next ? "3188:16021" : "3188:14049"}>
      {next ? (
        <>
          <button className="pr-skip" onClick={next}>
            SKIP
          </button>
          <header>
            <img src="/v8/profile/gaze.svg" alt="" />
            <h1>{copy.question}</h1>
            <p>{copy.change}</p>
          </header>
        </>
      ) : (
        <Header backLabel={common[languageKey(choice)].back} title={copy.language} back={paths.my} />
      )}
      <div className="pr-choices" role="group" aria-label={copy.language}>
        {languages.map((lang) => (
          <button
            key={lang}
            lang={welcomeCopy(lang).lang}
            aria-pressed={choice === lang}
            onClick={() => {
              choose(lang);
              if (!next) update({ language: lang });
            }}
          >
            {lang}
          </button>
        ))}
      </div>
      {next && (
        <button
          className="v-btn"
          onClick={() => {
            update({ language: choice });
            next();
          }}
        >
          {copy.confirm}
        </button>
      )}
    </div>
  );
}
