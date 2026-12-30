import "../passport.scss";
import type { ReactNode } from "react";
import type { RecapData } from "../model/recap";
import { CardArt } from "./CardArt";

export function Passport({ data, children }: { data: RecapData; children?: ReactNode }) {
  return (
    <div className="rc-passport">
      <div>
        <CardArt card="passport" data={data} label={data.copy.t("passportArt", data.stamps.length)} />
        {children}
        <div className="rc-cover" aria-hidden="true"><img src="/v8/recap/cover.webp" alt="" /><i /></div>
      </div>
    </div>
  );
}
