import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { photoIntent, PlaceVisual, useSheetDrag, useTravel, type Place } from "../../places";
import { caption } from "../data/courses";
import { Shape } from "./SaveGroups";
import { walkingPopo } from "./mapArt";

export function SavedSheet({ list, group, select, close, choose }: {
  list: Place[]; group?: string; select: (id?: string) => void; close: () => void; choose: (p: Place) => void;
}) {
  const { tr } = useDiscoveryCopy();
  const { groups, groupFor } = useTravel();
  const { handleProps, sheetProps } = useSheetDrag(close);
  return <article className="sm-saved" {...sheetProps}>
    <button className="tv-handle" aria-label={tr("저장한 곳 닫기")} {...handleProps} />
    <img className="sm-popo" src={walkingPopo} alt="" />
    <h2>{tr("저장한 곳")} {list.length}<small>{tr("최근 저장순")}</small></h2>
    <HorizontalScroll as="nav" aria-label={tr("저장 그룹")} wheel>
      <button aria-pressed={!group} onClick={() => select()}>{tr("전체")}</button>
      {groups.map(g => <button key={g.id} aria-pressed={group === g.id} onClick={() => select(g.id)}>
        <Shape shape={g.shape} />{g.name}
      </button>)}
    </HorizontalScroll>
    <div key={group}>
      {list.map(p => <button key={p.id} onClick={() => choose(p)} {...photoIntent(p.id, { gallery: true })}>
        <PlaceVisual place={p} alt="" />
        <span><strong>{tr(p.name)}</strong>{" "}<small>{tr(caption(p))}</small></span>
        <Shape shape={groupFor(p.id).shape} />
      </button>)}
      {!list.length && <p className="sm-empty">{tr("아직 저장한 곳이 없어요")}</p>}
    </div>
  </article>;
}
