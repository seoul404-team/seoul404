import { useState } from "react";
import { Dialog } from "../../../shared/ui/Dialog";
import { useTravel } from "../../places";
import type { SaveGroup } from "../../progress";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { GroupForm } from "./GroupForm";

// 저장 그룹의 점 세 개 메뉴. 고르는 동안 같은 시트 안에서 수정과 삭제 확인으로 바뀐다.
export function GroupMenu({ group, close }: { group: SaveGroup; close: () => void }) {
  const { tr, fill } = useDiscoveryCopy();
  const { keepGroup, removeGroup, onlyIn } = useTravel();
  const [step, setStep] = useState<"menu" | "edit" | "remove">("menu");
  const back = () => step === "menu" ? close() : setStep("menu");
  const lost = onlyIn(group.id).length;
  const name = tr(group.name);
  const title = step === "edit" ? tr("그룹 수정") : step === "remove" ? fill("{} 그룹을 삭제할까요?", name) : name;
  return <Dialog label={title} closeLabel={tr("닫기")} close={back}>
    {step === "edit" ? <GroupForm group={group} back={back} done={next => {
      keepGroup(next);
      close();
    }} /> : <div className="sm-groups">
      <h2>{title}</h2>
      {step === "menu" ? <>
        <button type="button" onClick={() => setStep("edit")}>{tr("수정")}</button>
        <button type="button" onClick={() => setStep("remove")}>{tr("삭제")}</button>
      </> : <>
        <p>{lost ? fill("이 그룹에만 저장한 {}곳은 저장도 취소돼요.", lost) : tr("저장이 취소되는 장소는 없어요.")}</p>
        <button type="button" className="v-btn" onClick={() => {
          removeGroup(group.id);
          close();
        }}>{tr("삭제")}</button>
        <button type="button" onClick={back}>{tr("취소")}</button>
      </>}
    </div>}
  </Dialog>;
}
