import { baseCopy } from "../data/copy";
import { tints } from "../../collection";
import { useGameStore, type Room } from "../../progress";
import { itemGroup } from "../model/decor";
import { arrange } from "../model/room";
import { Actions, RoomItem, type RoomEditor } from "./RoomItem";
import { RoomPopo } from "./RoomPopo";
import black from "./popo/black.svg";
import orange from "./popo/orange.svg";
import pink from "./popo/pink.svg";
import lime from "./popo/lime.svg";
import purple from "./popo/purple.svg";

// 저장된 포포 색 번호 순서. 기본 자세는 모든 색에서 같은 114×126 원화를 사용한다.
const restingPopo = [black, orange, pink, lime, purple];

type SceneProps = {
  items: string[];
  mode?: "base" | "dress" | "furnish";
  draft?: Room;
  editor?: RoomEditor;
};

export function Scene({ items, mode = "base", draft, editor }: SceneProps) {
  const { state } = useGameStore();
  const { t, label, directions } = baseCopy(state.language);
  const { props, popoDirection } = draft ?? arrange(items, state.room);
  const active = (index: number) => items.find((item) => itemGroup(item) === index);
  const outfit = active(0);
  const dress = mode === "dress";
  const selected = editor?.selected ?? "";
  const catSelected = (dress && !props[selected]) || selected === "포포";
  const surface = editor?.selected && itemGroup(editor.selected) >= 3;

  return (
    <div
      className={"rm-scene rm-" + mode}
      onClick={(event) => {
        if (event.target === event.currentTarget) editor?.select("");
      }}
    >
      <div className="rm-bg">
        <div style={{ backgroundColor: tints[active(3) ?? ""] }} />
        <div style={{ backgroundColor: tints[active(4) ?? ""] }} />
      </div>
      <div className="rm-stage">
        <div className="rm-cat" data-direction={popoDirection} data-selected={catSelected}>
          <button
            type="button"
            disabled={!editor}
            aria-label={t(dress ? "turn" : "popo")}
            aria-description={[outfit && label(outfit), directions[popoDirection]].filter(Boolean).join(" · ")}
            onClick={() => (dress && catSelected ? editor?.turn("포포") : editor?.select("포포"))}
          >
            {mode === "base" && !outfit && popoDirection === 0
              ? <img src={restingPopo[state.color] ?? black} alt={t("popo")} />
              : <RoomPopo popoLabel={t("popo")} outfitLabel={outfit && label(outfit)} direction={popoDirection} outfit={outfit} color={state.color} />}
          </button>
          {catSelected && editor && <Actions editor={editor} name={dress ? outfit : undefined} turn />}
        </div>
        {Object.entries(props).map(([name, position]) => (
          <RoomItem key={name} name={name} position={position} editor={editor} />
        ))}
        {surface && editor && (
          <div className="rm-surface" data-floor={itemGroup(editor.selected) === 4}>
            <Actions editor={editor} name={editor.selected} />
          </div>
        )}
      </div>
      <span className="rm-count">
        {t("count", items.filter((i) => itemGroup(i) >= 0).length)}
      </span>
    </div>
  );
}
