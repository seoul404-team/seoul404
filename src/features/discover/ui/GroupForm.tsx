import { useState } from "react";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { groupShapes, type SaveGroup } from "../../progress";
import { useTravel } from "../../places";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { mapIcon, outlineIcon, pickedIcon } from "./mapArt";

const labels = { paw: "발자국", star: "별", heart: "하트", fish: "생선", cat: "고양이", yarn: "털실" };

export function Shape({ shape, look }: Pick<SaveGroup, "shape"> & { look?: "outline" | "picked" }) {
  const src = look === "outline" ? outlineIcon(shape) : look === "picked" ? pickedIcon(shape) : mapIcon(shape);
  return <img className="sm-shape" src={src} alt="" />;
}

// 저장 그룹을 새로 만들거나, group을 넘기면 그 그룹을 고친다.
export function GroupForm({ group, back, done }: { group?: SaveGroup; back: () => void; done: (group: SaveGroup) => void }) {
  const { tr } = useDiscoveryCopy();
  const { groups } = useTravel();
  const original = group ? tr(group.name) : "";
  const [name, setName] = useState(original);
  const [memo, setMemo] = useState(group?.memo ?? "");
  const [shape, setShape] = useState<SaveGroup["shape"]>(group?.shape ?? "paw");
  const duplicate = groups.some(g => g.id !== group?.id && g.name === name.trim());
  return <form className="sm-create" onSubmit={e => {
    e.preventDefault();
    if (!name.trim() || duplicate) return;
    // 기본 그룹은 이름을 고치지 않았다면 앱 언어를 따라 계속 번역되게 둔다.
    done({ id: group?.id ?? crypto.randomUUID(), name: group && name === original ? group.name : name.trim(), shape, memo: memo.trim() });
  }}>
    <h2>{tr(group ? "그룹 수정" : "새 그룹")}</h2>
    <button type="button" className="sm-close" aria-label={tr("그룹 목록으로")} onClick={back}>
      <LineIcon name="close" />
    </button>
    <Shape shape={shape} />
    <label>
      <input autoFocus aria-label={tr("그룹 이름")} placeholder={tr("그룹 이름")} value={name} maxLength={20} required onChange={e => setName(e.target.value)} />
      {name && <button type="button" aria-label={tr("이름 지우기")} onClick={() => setName("")}><LineIcon name="close" size={16} /></button>}
      {name.length}/20
    </label>
    {duplicate && <small role="alert">{tr("같은 이름의 그룹이 있어요")}</small>}
    <label>
      <input aria-label={tr("메모")} placeholder={tr("메모를 남겨보라냥")} value={memo} maxLength={50} onChange={e => setMemo(e.target.value)} />
      {memo.length}/50
    </label>
    <div role="group" aria-label={tr("찜 모양")}>
      {/* 별은 저장한 곳 전체를 뜻하므로, 이미 쓰던 그룹에서만 남겨 둔다. */}
      {groupShapes.filter(s => s !== "star" || group?.shape === "star").map(s => (
        <button type="button" key={s} aria-label={tr(labels[s])} aria-pressed={s === shape} onClick={() => setShape(s)}>
          <Shape shape={s} look={s === shape ? "picked" : undefined} />
        </button>
      ))}
    </div>
    <button type="submit" disabled={!name.trim() || duplicate}>{tr("완료")}</button>
  </form>;
}
