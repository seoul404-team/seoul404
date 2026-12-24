import { bookCopy } from "../data/copy";
import { useState } from "react";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { welcomeCopy } from "../../onboarding";
import { useGameStore } from "../../progress";

export function Ticket({ onOpen }: { onOpen?: () => void }) {
  const { state } = useGameStore();
  const { t } = bookCopy(state.language);
  const [open, setOpen] = useState(false);
  if (!state.gift) return null;
  const { ticket, lang } = welcomeCopy(state.language);
  return (
    <>
      <button
        className="rm-ticket"
        onClick={() => {
          onOpen?.();
          setOpen(true);
        }}
      >
        <img src="/v8/room/ticket.webp" alt="" />
        <span>
          <b lang={lang}>{ticket}</b>
          <small>{t("gift")}</small>
        </span>
        <span aria-hidden="true">›</span>
      </button>
      {open && (
        <Dialog closeLabel={t("close")} label={ticket} close={() => setOpen(false)}>
          <div className="rm-ticket-detail">
            <img src="/v8/room/ticket.webp" alt="" />
            <h2 lang={lang}>{ticket}</h2>
            <p>{t("ticket", state.nickname)}</p>
            <Link className="v-btn" to={paths.exploration}>
              {t("withPopo")}
            </Link>
          </div>
        </Dialog>
      )}
    </>
  );
}
