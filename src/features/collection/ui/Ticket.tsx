import { useState } from "react";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { welcomeCopy } from "../../onboarding";
import { useGameStore } from "../../progress";

export function Ticket({ onOpen }: { onOpen?: () => void }) {
  const { state } = useGameStore();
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
          <small>포포의 첫 선물</small>
        </span>
        <span aria-hidden="true">›</span>
      </button>
      {open && (
        <Dialog label={ticket} close={() => setOpen(false)}>
          <div className="rm-ticket-detail">
            <img src="/v8/room/ticket.webp" alt="" />
            <h2 lang={lang}>{ticket}</h2>
            <p>{state.nickname}님이 서울에 처음 도착했을 때 포포에게 받은 승차권이에요.</p>
            <Link className="v-btn" to={paths.exploration}>
              포포와 탐사하기
            </Link>
          </div>
        </Dialog>
      )}
    </>
  );
}
