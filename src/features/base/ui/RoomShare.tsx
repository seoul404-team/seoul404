import { useEffect, useState } from "react";
import { useModal } from "../../../shared/ui/Dialog";
import { roomCard } from "./roomCard";
import { canSendCard, prepareKakao } from "./roomKakao";
import styles from "./RoomShare.module.scss";

const labels = {
  share: ["공유", "Share", "共有", "分享"],
  title: ["내 기지 공유하기", "Share my base", "基地をシェア", "分享我的基地"],
  caption: ["내가 꾸민 포포의 기지", "My base for Popo", "わたしが飾ったポポの基地", "我为波波布置的基地"],
  play: ["서울404 시작하기", "Play SEOUL404", "SEOUL404を始める", "打开 SEOUL404"],
  close: ["닫기", "Close", "閉じる", "关闭"],
  loading: ["이미지를 만들고 있어요", "Creating image", "画像を作成中です", "正在生成图片"],
  save: ["이미지 저장", "Save image", "画像を保存", "保存图片"],
  send: ["공유하기", "Share", "シェア", "分享"],
  create: ["카카오톡 카드 만들기", "Create KakaoTalk card", "カカオトークのカードを作る", "制作 KakaoTalk 卡片"],
  choose: ["카카오톡 친구 선택", "Choose in KakaoTalk", "カカオトークで相手を選ぶ", "选择 KakaoTalk 好友"],
  upload: ["카드를 만들면 이 이미지를 카카오 서버에 올려요. 최대 100일간 보관돼요.", "Creating a card uploads this image to Kakao for up to 100 days.", "カード作成時に画像をカカオに送信し、最大100日間保管します。", "制作卡片会将图片上传至 Kakao，最多保存 100 天。"],
  direct: ["이미지를 저장한 뒤 카카오톡에 사진으로 첨부할 수 있어요.", "Save the image to attach it in KakaoTalk.", "保存した画像をカカオトークに添付できます。", "保存图片后即可通过 KakaoTalk 发送。"],
  failed: ["기지를 불러오지 못했어요. 다시 시도해 주세요.", "Could not capture the room. Try again.", "画像を作成できませんでした。もう一度お試しください。", "无法生成图片，请重试。"],
  fallback: ["공유 창을 열지 못했어요. 이미지를 저장한 뒤 보내 주세요.", "Could not share. Save and send the image instead.", "共有できませんでした。保存して送信してください。", "分享失败，请保存后发送。"],
  busy: ["카드 준비 중…", "Preparing card…", "準備中…", "正在准备…"],
};
type Copy = (key: keyof typeof labels) => string;

export function RoomShare({ lang, surface }: { lang: string; surface: () => HTMLElement | null | undefined }) {
  const [room, setRoom] = useState<HTMLElement | null>(null);
  const index = Math.max(0, ["ko", "en", "ja", "zh-Hans"].indexOf(lang));
  const t: Copy = key => labels[key][index];
  return <>
    <button type="button" className={styles.shareRoom} aria-label={t("title")} onClick={() => setRoom(surface() ?? null)}>
      <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 12V2m-4 4 4-4 4 4M3 10v7h14v-7" />
      </svg>{t("share")}
    </button>
    {room && <Preview room={room} t={t} close={() => setRoom(null)} />}
  </>;
}

function Preview({ room, t, close }: { room: HTMLElement; t: Copy; close: () => void }) {
  const modal = useModal(close);
  const [image, setImage] = useState<{ url: string; file: File }>();
  const [error, setError] = useState<"failed" | "fallback">();
  const [send, setSend] = useState<() => void>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true, url = "";
    roomCard(room).then(file => {
      if (!active) return;
      url = URL.createObjectURL(file);
      setImage({ file, url });
    }).catch(() => { if (active) setError("failed"); });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [room]);

  const payload = image && { files: [image.file] };
  const mobile = payload && typeof navigator.share === "function" && navigator.canShare?.(payload);
  async function shareFile() {
    if (!payload) return;
    setError(undefined);
    try { await navigator.share(payload); }
    catch (e) {
      if (e && typeof e === "object" && "name" in e && e.name === "AbortError") return;
      setError("fallback");
    }
  }
  async function kakao() {
    if (!image || busy) return;
    setError(undefined);
    try {
      if (send) return send();
      setBusy(true);
      const launch = await prepareKakao(image.file, "SEOUL404", t("caption"), t("play"));
      setSend(() => launch);
    } catch { setError("fallback"); }
    finally { setBusy(false); }
  }
  return (
    <dialog {...modal} className={styles.roomDialog} aria-label={t("title")}>
      <header>
        <strong>{t("title")}</strong>
        <button type="button" aria-label={t("close")} onClick={close}>×</button>
      </header>
      {!image && !error && <p role="status">{t("loading")}</p>}
      {image && <>
        <img src={image.url} alt={t("caption")} />
        {canSendCard && !send && <p>{t("upload")}</p>}
        {!canSendCard && !mobile && <p>{t("direct")}</p>}
        {canSendCard && <button type="button" disabled={busy} onClick={kakao} className={styles.kakao}>
          {t(busy ? "busy" : send ? "choose" : "create")}
        </button>}
        <div>
          <a href={image.url} download={image.file.name}>{t("save")}</a>
          {mobile && <button type="button" onClick={shareFile}>{t("send")}</button>}
        </div>
      </>}
      {error && <p role="alert">{t(error)}</p>}
    </dialog>
  );
}
