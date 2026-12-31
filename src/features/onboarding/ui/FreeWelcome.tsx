import { useModal } from "../../../shared/ui/Dialog";
import type { welcomeCopy } from "../model/copy";

type Props = { copy: ReturnType<typeof welcomeCopy>["freeWelcome"]; close: () => void };

export function FreeWelcome({ copy, close }: Props) {
  const modal = useModal(close);
  return (
    <dialog {...modal} className="pr-free-welcome" aria-labelledby="free-title" aria-describedby="free-body">
      <div aria-hidden="true">
        <img src="/v8/discovery/popo.webp" width="100" alt="" />
      </div>
      <h2 id="free-title">{copy.title}</h2>
      <p id="free-body">{copy.body}</p>
      <button className="v-btn" onClick={close}>{copy.start}</button>
    </dialog>
  );
}
