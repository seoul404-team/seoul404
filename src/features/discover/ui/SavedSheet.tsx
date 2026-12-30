import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { AreaButton, photoIntent, PlaceVisual, useSheetDrag, useTravel, type Place } from "../../places";
import { caption } from "../data/courses";
import { Shape } from "./SaveGroups";
import { WalkingPopo } from "./WalkingPopo";
import { EmptyPopo } from "../../../shared/ui/EmptyPopo";
import { useGameStore } from "../../progress";

export function SavedSheet({ list, areas, chooseAreas, group, select, close, choose }: {
  list: Place[]; areas: string[]; chooseAreas: () => void; group?: string; select: (id?: string) => void; close: () => void; choose: (p: Place) => void;
}) {
  const { tr } = useDiscoveryCopy();
  const { groups, groupFor } = useTravel();
  const { state } = useGameStore();
  const otherGroups = !!group && state.saved.length > 0;
  const otherAreas = !group && areas.length > 0 && state.saved.length > 0;
  const { handleProps, sheetProps } = useSheetDrag(close);
  return <article className="sm-saved" {...sheetProps}>
    <button className="tv-handle" aria-label={tr("저장한 곳 닫기")} {...handleProps} />
    {!!list.length && <WalkingPopo still />}
    <h2>{tr("저장한 곳")} {list.length}<small>{tr("최근 저장순")}</small></h2>
    <HorizontalScroll as="nav" aria-label={tr("저장 그룹")} wheel>
      <AreaButton picked={areas} open={chooseAreas} />
      <i aria-hidden="true" />
      <button aria-pressed={!group} onClick={() => select()}>{tr("전체")}</button>
      {groups.map(g => <button key={g.id} aria-pressed={group === g.id} onClick={() => select(g.id)}>
        <Shape shape={g.shape} />{tr(g.name)}
      </button>)}
    </HorizontalScroll>
    <div key={[group, ...areas].join(":")}>
      {list.map(p => <button key={p.id} onClick={() => choose(p)} {...photoIntent(p.id, { gallery: true })}>
        <PlaceVisual place={p} alt="" />
        <span><strong>{tr(p.name)}</strong>{" "}<small>{tr(caption(p))}</small></span>
        <small>{tr(groupFor(p.id).name)}</small>
      </button>)}
      {!list.length && (
        <EmptyPopo kind="saved" color={state.color} title={tr(otherAreas ? "이 조건에 맞는 곳이 없어요" : "아직 저장한 곳이 없어요")}
          hint={tr(otherAreas ? "다른 동네에 저장한 장소도 확인해 보세요." : otherGroups ? "다른 그룹에 저장한 장소도 확인해 보세요." : "마음에 드는 장소에서 저장을 눌러 보세요.")} />
      )}
    </div>
  </article>;
}
