import { useState } from "react";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { Header } from "../../../shared/ui/Header";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { useGameStore } from "../../progress";
import { myCopy } from "../data/copy";

const logos = import.meta.glob<string>("/public/v8/profile/{Kakao,Google,Apple}.svg", {
  eager: true, query: "?inline", import: "default",
});
const providers = ["Kakao", "Google", "Apple"] as const;
const logo = (name: string) => <img src={logos[`/public/v8/profile/${name}.svg`]} width="20" height="20" alt="" />;

// 시연용이라 실제 인증은 없다. 고른 서비스 이름만 기억하고, 로그아웃해도 게임 기록은 지우지 않는다.
export function Account() {
  const { state, update } = useGameStore();
  const t = myCopy(state.language);
  const [sheet, open] = useState<"connect" | "logout">();
  const provider = providers.find((name) => name === state.linked);
  const close = () => open(undefined);
  const link = (linked: string) => {
    update({ linked });
    close();
  };
  return (
    <div lang={t.lang} className="pr-settings pr-account">
      <Header backLabel={t.back} title={t.account} back={paths.my} />
      <section className="pr-options">
        <div>
          {t.login}
          <span>{provider ? <>{logo(provider)}{t.providers[provider]}</> : t.guest}</span>
        </div>
        <button type="button" aria-haspopup="dialog" onClick={() => open("connect")}>
          {t.connect}
          <LineIcon name="chevron-right" size={16} />
        </button>
      </section>
      {provider && (
        <button type="button" className="pr-logout" aria-haspopup="dialog" onClick={() => open("logout")}>{t.logout}</button>
      )}
      {sheet === "connect" && (
        <Dialog label={t.connect} closeLabel={t.closeConnect} close={close}>
          <h2>{t.connect}</h2>
          <div className="pr-connect">
            {providers.map((name) => (
              <button type="button" key={name} className="v-btn light" aria-pressed={name === provider} onClick={() => link(name)}>
                {logo(name)}
                {t.providers[name]}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {sheet === "logout" && (
        <Dialog label={t.logoutTitle} closeLabel={t.back} close={close}>
          <h2>{t.logoutTitle}</h2>
          <p>{t.logoutHint}</p>
          <div className="pr-confirm">
            <button type="button" className="v-btn light" onClick={close}>{t.cancel}</button>
            <button type="button" className="v-btn" onClick={() => link("")}>{t.logout}</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
