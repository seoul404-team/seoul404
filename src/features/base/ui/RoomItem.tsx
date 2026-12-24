import { baseCopy } from "../data/copy";
import { useRef, type PointerEvent } from "react";
import { asset } from "../../../shared/assets/room";
import { useGameStore, type Placement } from "../../progress";
import { itemGroup } from "../model/decor";
import { constrain, directions, sprites, stage, toolbarCenter } from "../model/room";

export function RoomSprite({ name, direction = 0 }: { name: string; direction?: number }) {
  return (
    <span
      className="rm-object"
      aria-hidden="true"
      style={{
        backgroundImage: `url("${asset("directions/" + sprites[name] + ".webp")}")`,
        backgroundPosition: (direction / (directions.length - 1)) * 100 + "% 0",
      }}
    />
  );
}

type Drag = {
  id: number;
  clientX: number;
  clientY: number;
  scale: number;
  start: Placement;
  moved: boolean;
};
const tapSlop = 5;
const arrows: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export type RoomEditor = {
  selected: string;
  select: (name: string) => void;
  move: (name: string, position: Placement) => void;
  turn: (name: string) => void;
  remove: (name: string) => void;
  info: (name: string) => void;
};

export function Actions({
  editor,
  name,
  turn,
  offset = 0,
}: {
  editor: RoomEditor;
  name?: string;
  turn?: boolean;
  offset?: number | string;
}) {
  const { t, label } = baseCopy(useGameStore().state.language);
  return (
    <div
      className="rm-actions"
      role="group"
      aria-label={t("edit", name ? label(name) : t("popo"))}
      style={{ marginLeft: offset }}
    >
      {turn && <button onClick={() => editor.turn(name ?? "포포")}>{t("rotate")}</button>}
      {name && (
        <>
          <button onClick={() => editor.remove(name)}>
            {t(itemGroup(name) === 0 ? "takeOff" : "remove")}
          </button>
          <button onClick={() => editor.info(name)}>{t("info")}</button>
        </>
      )}
    </div>
  );
}

export function RoomItem({
  name,
  position,
  editor,
}: {
  name: string;
  position: Placement;
  editor?: RoomEditor;
}) {
  const copy = baseCopy(useGameStore().state.language);
  const drag = useRef<Drag | null>(null);
  const selected = editor?.selected === name;
  const { x, y, direction } = position;

  function start(e: PointerEvent<HTMLButtonElement>) {
    if (!editor || drag.current || e.button !== 0) return;
    const width = e.currentTarget.closest(".rm-stage")!.getBoundingClientRect().width;
    if (!width) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      moved: false,
      clientX: e.clientX,
      clientY: e.clientY,
      scale: stage.width / width,
      start: position,
    };
    editor.select(name);
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.clientX;
    const dy = e.clientY - d.clientY;
    // 선택할 때 손가락이 살짝 흔들려도 물건이 움직이지 않게 합니다.
    if (!d.moved && Math.hypot(dx, dy) < tapSlop) return;
    d.moved = true;
    editor?.move(
      name,
      constrain({
        ...d.start,
        x: d.start.x + dx * d.scale,
        y: d.start.y + dy * d.scale,
      }),
    );
  }

  function finish(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (e.type === "pointerup") move(e);
    else if (d.moved) editor?.move(name, d.start);
    drag.current = null;
  }

  const menu = toolbarCenter(position);
  return (
    <div
      className="rm-prop"
      data-direction={direction}
      data-below={menu.y > y}
      style={{ left: x, top: y, zIndex: selected ? 500 : y + 33 }}
    >
      <button
        type="button"
        aria-label={copy.t("placed", copy.label(name))}
        aria-description={copy.directions[direction]}
        aria-pressed={selected}
        disabled={!editor}
        onClick={() => editor?.select(name)}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onKeyDown={(e) => {
          const delta = arrows[e.key];
          if (!delta || !editor) return;
          e.preventDefault();
          editor.select(name);
          const step = e.shiftKey ? 12 : 3;
          editor.move(name, constrain({ ...position, x: x + delta[0] * step, y: y + delta[1] * step }));
        }}
      >
        <RoomSprite name={name} direction={direction} />
        {selected && (
          <span className="rm-selection" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
      </button>
      {selected && <Actions editor={editor} name={name} turn offset={`min(${menu.x - x}px, 100cqw - ${x + 93}px)`} />}
    </div>
  );
}
