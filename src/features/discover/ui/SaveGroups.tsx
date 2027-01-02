import { LineIcon } from "../../../shared/ui/LineIcon";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useLayoutEffect, useRef, useState } from "react";
import { type SaveGroup, useGameStore } from "../../progress";
import { byId, useTravel } from "../../places";
import { Dialog } from "../../../shared/ui/Dialog";
import { MoodPopo } from "../../../shared/ui/MoodPopo";
import { GroupForm, Shape } from "./GroupForm";
import { PlaceMark } from "./PlaceMark";
import "./mapCard.scss";

// 여러 그룹을 고른 뒤 저장을 눌러야 반영된다. 모두 해제하고 누르면 저장이 취소된다.
export function SaveGroups({ placeId, close, done }: {
  placeId: string; close: () => void; done: (groups: SaveGroup[]) => void;
}) {
  const { tr } = useDiscoveryCopy();
  const { state } = useGameStore();
  const { groups, groupsFor, saved, saveIn, keepGroup } = useTravel();
  const kept = saved(placeId);
  const [picked, setPicked] = useState(() => kept ? groupsFor(placeId).map(g => g.id) : []);
  const [adding, setAdding] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const listTop = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    if (adding || listTop.current === undefined) return;
    if (list.current) list.current.scrollTop = listTop.current;
    addButton.current?.focus({ preventScroll: true });
  }, [adding]);
  const place = byId(placeId);
  const chosen = groups.filter(g => picked.includes(g.id));
  function dismiss() {
    if (adding) setAdding(false);
    else close();
  }
  return (
    <Dialog label={tr(adding ? "새 그룹" : "어디에 저장할까냥?")} closeLabel={tr("닫기")} close={dismiss}>
      <MoodPopo className="sm-group-popo" mood="happy" color={state.color} />
      {adding ? <GroupForm back={dismiss} done={group => {
        keepGroup(group);
        setPicked([...picked, group.id]);
        setAdding(false);
      }} /> : <div className="sm-groups">
        <header>
          {place && <PlaceMark place={place} className="sm-mark" />}
          <div>
            <h2>{tr("어디에 저장할까냥?")}</h2>
            {place && <p>{tr(place.name)}</p>}
          </div>
        </header>
        <div className="sm-group-list" ref={list}>
          <button ref={addButton} type="button" onClick={() => {
            listTop.current = list.current?.scrollTop;
            setAdding(true);
          }}>
            <span className="sm-group-add" aria-hidden="true"><LineIcon name="plus" /></span>{tr("새 그룹 추가")}
          </button>
          {groups.map(g => {
            const checked = picked.includes(g.id);
            return <label key={g.id}>
              <input type="checkbox" checked={checked} onChange={() => setPicked(checked ? picked.filter(id => id !== g.id) : [...picked, g.id])} />
              <i className="sm-group-icon"><Shape shape={g.shape} look={checked ? undefined : "outline"} /></i>
              <span><strong>{tr(g.name)}</strong>{" "}<small>{state.saved.filter(id => saved(id) && groupsFor(id).some(own => own.id === g.id)).length}{tr("곳")}</small></span>
              <b aria-hidden="true"><LineIcon name="check" /></b>
            </label>;
          })}
        </div>
        <button type="button" className="v-btn" disabled={!kept && !chosen.length} onClick={() => {
          saveIn(placeId, chosen.map(g => g.id));
          done(chosen);
        }}>{tr(kept && !chosen.length ? "저장 취소" : "저장")}</button>
      </div>}
    </Dialog>
  );
}
