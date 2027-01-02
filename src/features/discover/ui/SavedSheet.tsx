import { useRef, useState } from "react";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { AreaButton, photoIntent, useSheetDrag, useTravel, type Place } from "../../places";
import { caption } from "../data/courses";
import { GroupMenu } from "./GroupMenu";
import { Shape } from "./GroupForm";
import { PlaceMark } from "./PlaceMark";
import { WalkingPopo } from "./WalkingPopo";
import { EmptyPopo } from "../../../shared/ui/EmptyPopo";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { useSheetExit } from "../../../shared/ui/sheetExit";
import { mapSheets } from "./mapArt";
import { useGameStore } from "../../progress";

// 그룹 전체를 한 번에 볼 때 쓰는 값. 그룹 id와 겹치지 않는다.
export const allGroups = "all";

// 처음에는 저장 그룹을, 그룹을 고르면 그 안의 장소를 보여 준다.
export function SavedSheet({ list, areas, chooseAreas, group, select, close, choose }: {
  list: Place[]; areas: string[]; chooseAreas: () => void; group?: string; select: (id?: string) => void; close: () => void; choose: (p: Place) => void;
}) {
  const { tr, fill } = useDiscoveryCopy();
  const { groups, groupsFor } = useTravel();
  const { state } = useGameStore();
  const [editing, setEditing] = useState<string>();
  const { handleProps, sheetProps } = useSheetDrag(close);
  const sheet = useRef<HTMLElement>(null);
  useSheetExit(sheet, mapSheets);
  const shown = groups.find(g => g.id === group);
  const managed = groups.find(g => g.id === editing);
  const otherGroups = !!shown && state.saved.length > 0;
  const otherAreas = !shown && areas.length > 0 && state.saved.length > 0;
  return <article ref={sheet} className="sm-saved" {...sheetProps}>
    <button className="tv-handle" aria-label={tr("저장한 곳 닫기")} {...handleProps} />
    {!!list.length && <WalkingPopo still />}
    <header>
      {group && <button type="button" aria-label={tr("그룹 목록으로")} onClick={() => select()}><LineIcon name="chevron-left" /></button>}
      <h2>{tr(shown?.name ?? (group ? "전체" : "저장한 곳"))} {list.length}</h2>
      <AreaButton picked={areas} open={chooseAreas} />
    </header>
    {!list.length ? <div>
      <EmptyPopo kind="saved" color={state.color} title={tr(otherAreas ? "이 조건에 맞는 곳이 없어요" : "아직 저장한 곳이 없어요")}
        hint={tr(otherAreas ? "다른 동네에 저장한 장소도 확인해 보세요." : otherGroups ? "다른 그룹에 저장한 장소도 확인해 보세요." : "마음에 드는 장소에서 저장을 눌러 보세요.")} />
    </div> : group ? <div key={[group, ...areas].join(":")}>
      {list.map(p => <button key={p.id} onClick={() => choose(p)} {...photoIntent(p.id, { gallery: true })}>
        <PlaceMark place={p} className="sm-mark" />
        <span><strong>{tr(p.name)}</strong>{" "}<small>{tr(caption(p))}</small></span>
        {!shown && <small>{groupsFor(p.id).map(g => tr(g.name)).join(" · ")}</small>}
      </button>)}
    </div> : <ul aria-label={tr("저장 그룹")}>
      <li><button type="button" onClick={() => select(allGroups)}>
        <Shape shape="star" />
        <span><strong>{tr("전체")}</strong>{" "}<small>{list.length}{tr("곳")}</small></span>
      </button></li>
      {groups.map(g => <li key={g.id}>
        <button type="button" onClick={() => select(g.id)}>
          <Shape shape={g.shape} />
          <span><strong>{tr(g.name)}</strong>{" "}<small>{list.filter(p => groupsFor(p.id).some(own => own.id === g.id)).length}{tr("곳")}{g.memo && " · " + g.memo}</small></span>
        </button>
        <button type="button" className="sm-group-more" aria-label={fill("{} 그룹 메뉴", tr(g.name))} aria-haspopup="dialog" onClick={() => setEditing(g.id)}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="5" r="1.75" /><circle cx="12" cy="12" r="1.75" /><circle cx="12" cy="19" r="1.75" />
          </svg>
        </button>
      </li>)}
    </ul>}
    {managed && <GroupMenu group={managed} close={() => setEditing(undefined)} />}
  </article>;
}
