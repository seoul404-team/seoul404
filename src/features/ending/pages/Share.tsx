import { LineIcon } from "../../../shared/ui/LineIcon";
import "../ending.scss";
import { useEffect, useState } from "react";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { collected } from "../../collection";
import { useGameStore } from "../../progress";
import { shareImage } from "../model/postcard";

export function Share() {
  const { cleared, stamps } = useGameStore();
  const count = "모은 카드 " + collected(cleared) + "장";
  const stats = "챕터 " + stamps.length + " · 스탬프 " + stamps.length;
  const [image, setImage] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    shareImage(count, stats)
      .then(setImage)
      .catch(() => setNotice("카드를 만들지 못했어요. 다시 시도해 주세요."));
  }, [count, stats]);
  async function action(share: boolean) {
    try {
      if (share) {
        const blob = await (await fetch(image)).blob();
        const file = new File([blob], "서울404.png", { type: "image/png" });
        if (!navigator.canShare?.({ files: [file] })) {
          setNotice("이 브라우저에서는 카드를 저장한 뒤 공유해 주세요.");
          return;
        }
        await navigator.share({ files: [file] });
      } else {
        await navigator.clipboard.writeText(location.origin + "/");
        setNotice("서울404 시작 링크를 복사했어요.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setNotice("브라우저 권한을 확인해 주세요.");
    }
  }
  return (
    <div className="rm-page rm-share">
      <Header title="" back={paths.recap} />
      {image && (
        <>
          <img src={image} alt={count + " " + stats} />
          <div>
            <button onClick={() => action(true)}>
              <b><LineIcon name="external" /></b>스토리
            </button>
            <a href={image} download="서울404.png">
              <b><LineIcon name="download" /></b>저장
            </a>
            <button onClick={() => action(false)}>
              <b><LineIcon name="external" /></b>링크
            </button>
          </div>
        </>
      )}
      <p role="status">{notice}</p>
    </div>
  );
}
