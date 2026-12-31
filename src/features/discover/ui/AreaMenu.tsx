import { useEffect, useEffectEvent, useRef, type CSSProperties } from "react";
import { districtInks } from "../../../shared/assets/districts";
import { areas, title } from "../../places";
import { districtTones } from "../data/districtColors";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";

// 동네 칩 바로 아래에 열리는 목록. 고르거나 바깥을 누르면 닫힌다.
export function AreaMenu({ at, selected, choose, close }: {
  at: { left: number; top: number };
  selected?: string;
  choose: (area: string) => void;
  close: () => void;
}) {
  const { tr } = useDiscoveryCopy();
  const menu = useRef<HTMLDivElement>(null);
  const dismiss = useEffectEvent((event: PointerEvent | KeyboardEvent) => {
    if (event instanceof KeyboardEvent ? event.key !== "Escape" :
      menu.current?.contains(event.target as Node) || (event.target as Element).closest?.(".sm-area-button")) return;
    close();
  });
  useEffect(() => {
    const leave = (event: PointerEvent | KeyboardEvent) => dismiss(event);
    document.addEventListener("pointerdown", leave, true);
    document.addEventListener("keydown", leave);
    return () => {
      document.removeEventListener("pointerdown", leave, true);
      document.removeEventListener("keydown", leave);
    };
  }, []);
  return <div ref={menu} id="area-menu" className="sm-area-menu" role="group" aria-label={tr("동네 선택")} style={at}>
    {["seoul", ...areas].map(area => {
      const key = area as keyof typeof districtInks;
      return <button key={area} type="button" aria-pressed={selected === area} onClick={() => choose(area)}
        style={area === "seoul" ? undefined : { "--ink": districtInks[key], "--ground": districtTones[key].ground } as CSSProperties}>
        {tr(area === "seoul" ? "서울 전체" : title(area))}
      </button>;
    })}
  </div>;
}
