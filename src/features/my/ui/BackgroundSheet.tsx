import { useState } from "react";
import { isPhoto, popoBackground, popoBackgrounds } from "../../../shared/assets/popo";
import { Dialog } from "../../../shared/ui/Dialog";
import type { myCopy } from "../data/copy";
import { shrinkPhoto } from "../model/photo";
import { Avatar } from "./Avatar";
import { PhotoIcon } from "./PhotoIcon";

export function BackgroundSheet({ color, background, select, close, copy }: {
  color: number;
  background: string;
  select: (background: string) => void;
  close: () => void;
  copy: ReturnType<typeof myCopy>;
}) {
  const [failed, setFailed] = useState(false);
  const photo = isPhoto(background);
  return (
    <Dialog label={copy.chooseBackground} closeLabel={copy.closeBackground} close={close}>
      <h2>{copy.chooseBackground}</h2>
      <div className="pr-backgrounds">
        {popoBackgrounds.map(({ id }, i) => (
          <button
            key={id}
            type="button"
            aria-label={copy.backgrounds[i]}
            aria-pressed={id === background}
            onClick={() => select(id)}
          >
            <Avatar color={color} background={id} />
          </button>
        ))}
      </div>
      <label className="pr-photo" data-selected={photo} style={photo ? { background: `linear-gradient(#0006, #0006), ${popoBackground(background)}` } : undefined}>
        <input
          type="file"
          accept="image/*"
          onClick={(e) => { e.currentTarget.value = ""; }}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              select(await shrinkPhoto(file));
              setFailed(false);
            } catch {
              setFailed(true);
            }
          }}
        />
        <PhotoIcon />
        {copy.myPhoto}
      </label>
      {failed && <p role="alert">{copy.photoError}</p>}
      <button className="v-btn" type="button" onClick={close}>{copy.done}</button>
    </Dialog>
  );
}
