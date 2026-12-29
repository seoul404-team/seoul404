import { baseCopy } from "../data/copy";
import { useRef, type PointerEvent } from "react";
import { asset } from "../../../shared/assets/room";
import { useLanguage, type Placement, type Room } from "../../progress";
import { artwork, itemGroup } from "../model/decor";
import { displayItem, dragTarget, dimensions, directions, modelY, pixelOffset, sprites, stage, toolbarCenter } from "../model/room";

// 첫 분류(침대) 12개만 원본 PNG 그대로 묶는다. 목록과 방에 같은 이미지를 쓴다.
const firstFurniture = import.meta.glob<string>("/public/v8/studio/2-{6,7,8,30,31,32,33,34,35,78,79,80}.png", {
  eager: true, query: "?inline", import: "default",
});

export function RoomSprite({ name, direction = 0, preview = false }: { name: string; direction?: number; preview?: boolean }) {
  if (sprites[name] === "studio" || itemGroup(name) === 5) {
    const path = artwork(name);
    const inline = firstFurniture["/public" + path];
    return (
      <img alt="" draggable={false} loading={preview && !inline ? "lazy" : "eager"} src={inline ?? path}
        style={{width:"100%",height:"100%",objectFit:"contain",imageRendering:"pixelated",transform: direction >= 4 ? "scaleX(-1)" : undefined}} />
    );
  }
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
  screenY: number;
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
  drag: (active: boolean) => void;
  drop: (name: string) => void;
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
  const { t, label } = baseCopy(useLanguage());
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
  children,
  props,shelf,edge=stage.height,
  dress,
  description,
  active,
  onTalk,
}: {
  props:Room["props"]; shelf:number; edge?:number;
  children?: React.ReactNode;
  dress?: boolean;
  description?: string;
  active?: boolean;
  onTalk?: () => void;
  name: string;
  position: Placement;
  editor?: RoomEditor;
}) {
  const copy = baseCopy(useLanguage());
  const drag = useRef<Drag | null>(null);
  const selected = active ?? editor?.selected === name;
  const cat = name === "포포";
  const [width,height] = dimensions(name);
  const skipClick = useRef(false);
  const {x,direction}=position;
  const {y,z}=displayItem(name,position,props,shelf,edge);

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
      screenY: y,
    };
    skipClick.current = false;
    if (!cat) editor.select(name);
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.clientX;
    const dy = e.clientY - d.clientY;
    // 선택할 때 손가락이 살짝 흔들려도 물건이 움직이지 않게 합니다.
    if (!d.moved && Math.hypot(dx, dy) < tapSlop) return;
    if (!d.moved) { editor?.select(name); editor?.drag(true); }
    d.moved = true;
    editor?.move(
      name,
      dragTarget(name,{
        ...d.start,
        x: d.start.x + dx * d.scale,
        y: dy===0 ? d.start.y : modelY(name,d.screenY+dy*d.scale,edge),
      },props,shelf),
    );
  }

  function finish(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (e.type === "pointerup") move(e);
    else if (d.moved) editor?.move(name,dragTarget(name,d.start,props,shelf));
    if (d.moved) {
      skipClick.current = true;
      editor?.drag(false);
      if (e.type === "pointerup") editor?.drop(name);
    }
    drag.current = null;
  }

  const menu = toolbarCenter({...position,y});
  return (<>
    <div
      className={"rm-prop" + (cat?" rm-pet":"")} data-kind={itemGroup(name)}
      data-direction={direction}
      data-below={menu.y > y}
      style={{
        left: x, top: y, width, height, zIndex: z,
        transform: `translate(${pixelOffset(x, width, stage.width / 2)}px, ${pixelOffset(y, height, 391)}px)`,
      }}
    >
      <button
        type="button"
        aria-label={cat ? copy.t(dress?"turn":"popo") : copy.t("placed", copy.label(name))}
        aria-description={description ?? copy.directions[direction]}
        aria-pressed={editor ? selected : undefined}
        disabled={!editor && !onTalk}
        onClick={() => {
          if (onTalk) { onTalk(); return; }
          if (skipClick.current) { skipClick.current=false; return; }
          if (cat && dress && selected) editor?.turn(name);
          else editor?.select(name);
        }}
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
          editor.move(name,dragTarget(name,{...position,x:x+delta[0]*step,y:y+delta[1]*step},props,shelf));
        }}
      >
        {children ?? <RoomSprite name={name} direction={direction} />}
        {selected && !cat && (
          <span className="rm-selection" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
      </button>
    </div>
    {selected && editor && !dress && <div className="rm-context" style={{position:"absolute",left:menu.x,top:menu.y>y?y+height/2+62:y-height/2,zIndex:10000}}>
      <Actions editor={editor} name={cat ? undefined : name} turn/>
    </div>}
    </>
  );
}
