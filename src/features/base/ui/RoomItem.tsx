import { baseCopy } from "../data/copy";
import { useRef, type PointerEvent } from "react";
import { asset } from "../../../shared/assets/room";
import { useLanguage, type Placement, type Room } from "../../progress";
import { findPlace, placeArtSrc } from "../../places";
import { artwork, isPlaceCard, itemGroup, souvenirs } from "../model/decor";
import styles from "./Studio.module.scss";
import { displayItem, dragTarget, dimensions, directions, modelY, pixelOffset, sprites, stage, toolbarCenter } from "../model/room";

// 두 모드의 기본 배치와 첫 분류(침대) 12개는 방과 목록에 같은 PNG를 사용한다.
const firstFurniture = import.meta.glob<string>("/public/v8/studio/{2-11,2-57,2-89,2-104,5-2,5-17,5-24,5-35,5-39,5-43,5-58,5-61,2-6,2-7,2-8,2-30,2-31,2-32,2-33,2-34,2-35,2-78,2-79,2-80}.png", {
  eager: true, query: "?inline", import: "default",
});

export function RoomSprite({ name, direction = 0, preview = false }: { name: string; direction?: number; preview?: boolean }) {
  const game = souvenirs.get(name);
  if (game?.place === name) {
    const place = findPlace(game);
    return (
      <span className={styles.postcard} aria-hidden="true">
        {place && <img alt="" draggable={false} src={placeArtSrc(place.thumb)} />}
      </span>
    );
  }
  if (sprites[name] === "studio" || itemGroup(name) === 5) {
    const path = artwork(name);
    const inline = firstFurniture["/public/" + path.slice(import.meta.env.BASE_URL.length)];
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

function ActionButton({ label, onClick, children }: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}>
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </button>
  );
}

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
      {turn && (
        <ActionButton label={t("rotate")} onClick={() => editor.turn(name ?? "포포")}>
          <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8.25M21 3v5.25h-5.25" />
        </ActionButton>
      )}
      {name && (
        <>
          <ActionButton label={t(itemGroup(name) === 0 ? "takeOff" : "remove")} onClick={() => editor.remove(name)}>
            <circle cx="12" cy="12" r="9" />
            <path d="M8 12h8" />
          </ActionButton>
          <ActionButton label={t("info")} onClick={() => editor.info(name)}>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="8" r="1.15" fill="currentColor" stroke="none" />
            <path d="M12 11.5V16" />
          </ActionButton>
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
  const touch = useRef<{id: number; x: number; y: number} | null>(null);
  const {x,direction}=position;
  const {y,z}=displayItem(name,position,props,shelf,edge);

  function start(e: PointerEvent<HTMLButtonElement>) {
    if (onTalk) {
      skipClick.current = false;
      if (e.pointerType === "touch" && e.isPrimary && e.button === 0) {
        touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
      return;
    }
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
    if (onTalk) {
      const start = touch.current;
      if (!start || start.id !== e.pointerId) return;
      touch.current = null;
      // 터치는 손을 뗄 때 한 번만 처리한다. 스크롤 취소와 뒤따르는 합성 클릭은 제외한다.
      skipClick.current = true;
      if (e.type === "pointerup" && Math.hypot(e.clientX-start.x, e.clientY-start.y) <= 10) onTalk();
      return;
    }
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
        onClick={e => {
          if (onTalk) {
            if (!skipClick.current || e.detail === 0) onTalk();
            skipClick.current = false;
            return;
          }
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
    {selected && editor && !dress && <div className="rm-context" data-below={menu.y > y}
      style={{position:"absolute",left:menu.x,top:menu.y>y?y+height/2:y-height/2,zIndex:10000}}>
      <Actions editor={editor} name={cat ? undefined : name} turn={!isPlaceCard(name)}/>
    </div>}
    </>
  );
}
