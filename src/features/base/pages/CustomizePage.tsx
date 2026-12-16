import { useState } from "react";
import { useLocation } from "react-router";
import { Page } from "../../../shared/ui/Page";
import { paths } from "../../../shared/navigation/paths";
import { initialTab, labels, tabKeys } from "../model/customize";
export function CustomizePage() {
  const { state } = useLocation();
  const [tab, setTab] = useState(() => initialTab(state));
  return (
    <Page title="꾸미기" back={paths.base}>
      <div className="choices">
        {tabKeys.map((k) => (
          <button key={k} aria-pressed={k === tab} onClick={() => setTab(k)}>
            {labels[k]}
          </button>
        ))}
      </div>
      <p>선택한 분류 · {labels[tab]}</p>
    </Page>
  );
}
