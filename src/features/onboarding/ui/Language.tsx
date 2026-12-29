import { common, languageKey } from "../../../shared/i18n";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";
import { languages, welcomeCopy } from "../model/copy";

type Props = { next?: () => void; covered?: boolean };

export function Language({ next, covered }: Props) {
  const { state, update } = useGameStore();
  const copy = welcomeCopy(state.language);
  return (
    <div
      inert={covered}
      aria-hidden={covered}
      lang={copy.lang}
      className={next ? "pr-welcome pr-lang" : "pr-settings pr-lang"}
      data-node-id={next ? "3188:16021" : "3188:14049"}
    >
      {next ? (
        <header>
          <img src="/v8/profile/gaze.svg" alt="" />
          <h1 key={copy.lang}>{copy.question}</h1>
          <p key={copy.lang + "-hint"}>{copy.change}</p>
        </header>
      ) : (
        <Header backLabel={common[languageKey(state.language)].back} title={copy.language} back={paths.my} />
      )}
      <div className="pr-choices" role="group" aria-label={copy.language}>
        {languages.map((lang) => (
          <button
            key={lang}
            lang={welcomeCopy(lang).lang}
            aria-pressed={state.language === lang}
            onClick={() => {
              if (state.language !== lang) update({ language: lang });
            }}
          >
            {lang}
          </button>
        ))}
      </div>
      {next && (
        <button className="v-btn" onClick={next}>
          <span key={copy.lang}>{copy.confirm}</span>
        </button>
      )}
    </div>
  );
}
