import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { photoIntent, PlaceVisual, useTravel, type Place } from "../../places";
import { useSheetDrag } from "../../places/hooks/useSheetDrag";
import { Shape } from "./SaveGroups";
import { walkingPopo } from "./mapArt";

export function SavedSheet({ list, group, select, close, choose }: {
  list: Place[]; group?: string; select: (id?: string) => void; close: () => void; choose: (p: Place) => void;
}) {
  const { groups, groupFor } = useTravel();
  const { handleProps, sheetProps } = useSheetDrag(close);
  return <article className="sm-saved" {...sheetProps}>
    <button className="tv-handle" aria-label="저장한 곳 닫기" {...handleProps} />
    <img className="sm-popo" src={walkingPopo} alt="" />
    <h2>저장한 곳 {list.length}<small>최근 저장순</small></h2>
    <HorizontalScroll as="nav" aria-label="저장 그룹">
      <button aria-pressed={!group} onClick={() => select()}>전체</button>
      {groups.map(g => <button key={g.id} aria-pressed={group === g.id} onClick={() => select(g.id)}>
        <Shape shape={g.shape} />{g.name}
      </button>)}
    </HorizontalScroll>
    <div key={group}>
      {list.map(p => <button key={p.id} onClick={() => choose(p)} {...photoIntent(p.id)}>
        <PlaceVisual place={p} alt="" />
        <span><strong>{p.name}</strong>{" "}<small>{p.category} · {p.summary}</small></span>
        <em>{p.game ? "숨은 명소" : "유명한 곳"}</em><Shape shape={groupFor(p.id).shape} />
      </button>)}
      {!list.length && <p className="sm-empty">아직 저장한 곳이 없어요</p>}
    </div>
  </article>;
}
