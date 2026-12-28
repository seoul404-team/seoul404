import type { ReactNode } from "react";
import { popoBackground } from "../../../shared/assets/popo";
import { Portrait } from "./Portrait";

export function Avatar({ color, background, children }: { color: number; background?: string; children?: ReactNode }) {
  return (
    <span className="pr-avatar" style={{ background: popoBackground(background) }}>
      <Portrait color={color} />
      {children}
    </span>
  );
}
