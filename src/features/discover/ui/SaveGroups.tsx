import { useState } from "react";
import { groupShapes, type SaveGroup, useGameStore } from "../../progress";
import { useTravel } from "../../places";
import { Dialog } from "../../../shared/ui/Dialog";
import { mapIcon } from "./mapArt";

const labels = { paw: "발자국", heart: "하트", fish: "생선", cat: "고양이", yarn: "털실" };

export function Shape({ shape }: Pick<SaveGroup, "shape">) {
  return <img className="sm-shape" src={mapIcon(shape)} alt="" />;
}

export function SaveGroups({ placeId, close, done }: {
  placeId: string; close: () => void; done: (group?: SaveGroup) => void;
}) {
  const { state } = useGameStore();
  const { groups, groupFor, saved, saveIn } = useTravel();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [memo, setMemo] = useState("");
  const [shape, setShape] = useState<SaveGroup["shape"]>("paw");
  const duplicate = groups.some(g => g.name === name.trim());
  const current = saved(placeId) && groupFor(placeId);
  function choose(group?: SaveGroup) {
    saveIn(placeId, group);
    done(group);
  }
  if (!adding) return (
    <Dialog label="어디에 저장할까냥?" close={close}>
      <div className="sm-groups">
        <h2>어디에 저장할까냥?</h2>
        <div className="sm-group-list">
          {groups.map(g => (
            <button key={g.id} aria-pressed={!!current && current.id === g.id} onClick={() => choose(g)}>
              <Shape shape={g.shape} />
              <span><strong>{g.name}</strong>{" "}<small>{state.saved.filter(id => saved(id) && groupFor(id).id === g.id).length}곳</small></span>
              <b aria-hidden="true">{current && current.id === g.id ? "✓" : "+"}</b>
            </button>
          ))}
        </div>
        <button onClick={() => setAdding(true)}>새 그룹 추가</button>
        {current && <button onClick={() => choose()}>저장 취소</button>}
      </div>
    </Dialog>
  );
  return (
    <Dialog label="새 그룹" close={() => setAdding(false)}>
      <form className="sm-create" onSubmit={e => {
        e.preventDefault();
        if (name.trim() && !duplicate) choose({ id: crypto.randomUUID(), name: name.trim(), shape, memo: memo.trim() });
      }}>
        <h2>새 그룹</h2>
        <button type="button" className="sm-close" aria-label="그룹 목록으로" onClick={() => setAdding(false)}>
          <img src={mapIcon("close")} alt="" />
        </button>
        <Shape shape={shape} />
        <label>
          <input autoFocus aria-label="그룹 이름" placeholder="그룹 이름" value={name} maxLength={20} required onChange={e => setName(e.target.value)} />
          {name && <button type="button" aria-label="이름 지우기" onClick={() => setName("")}>×</button>}
          {name.length}/20
        </label>
        {duplicate && <small role="alert">같은 이름의 그룹이 있어요</small>}
        <label>
          <input aria-label="메모" placeholder="메모를 남겨보라냥" value={memo} maxLength={50} onChange={e => setMemo(e.target.value)} />
          {memo.length}/50
        </label>
        <div role="group" aria-label="찜 모양">
          {groupShapes.map(s => (
            <button type="button" key={s} aria-label={labels[s]} aria-pressed={s === shape} onClick={() => setShape(s)}>
              <Shape shape={s} />
            </button>
          ))}
        </div>
        <button type="submit" disabled={!name.trim() || duplicate}>완료</button>
      </form>
    </Dialog>
  );
}
