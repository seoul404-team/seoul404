import "../recap.scss";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router";
import { hiddenColor } from "../../../shared/assets/popo";
import { paths } from "../../../shared/navigation/paths";
import { useBack } from "../../../shared/navigation/useBack";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { useGameStore } from "../../progress";
import { artOf, backdrops, backdropStyle, cardImage, receiptRows } from "../model/drawing";
import { makeRecap, type Card, type RecapData } from "../model/recap";
import { CardArt } from "../ui/CardArt";
import { HiddenColor } from "../ui/HiddenColor";
import { useDotMotion } from "../ui/useDotMotion";

function describe(card: Card, data: RecapData) {
  switch (card) {
    case "box": return "상자에서 나온 포포와 서울 물건들";
    case "tickets": return "서울행 승차권과 고향행 승차권";
    case "passport": return `포포 여권, 스탬프 ${data.stamps.length}개`;
    case "receipt": return "영수증: " + receiptRows(data).map(({ name, plays }) => `${name} ${plays}판`).join(", ") + `, 모두 ${data.total}판`;
    case "type": return `여행자 유형 카드: ${data.traveler?.name}`;
    case "photos": return "서울에서 찍은 포포 사진 네 장";
  }
}

export function Recap() {
  const { state, stamps, update } = useGameStore();
  const { trip, started, plays, best, feats } = state;
  const stamped = stamps.join();
  // 기록이 바뀔 때만 다시 만들어 그림을 다시 그리지 않는다.
  const data = useMemo(() => makeRecap(state, stamps), [trip, started, plays, best, feats, stamped]);
  const { state: from } = useLocation();
  const [step, setStep] = useState(() => from?.card === "photos" ? data.cards.length - 1 : 0);
  const [notice, setNotice] = useState("");
  const [gift, setGift] = useState(false);
  const goBack = useBack(paths.my);
  const navigate = useNavigate();
  const file = useRef<{ card: Card; data: RecapData; image: File }>(undefined);
  const busy = useRef(false);
  const index = Math.min(step, data.cards.length - 1);
  const card = data.cards[index];
  const { title, text } = data.words[card];
  const { color, soft } = backdrops[card];
  const motion = useDotMotion<HTMLDivElement>(gift ? "gift" : card);
  const paper = artOf("receipt", data);

  function move(by: number) {
    setNotice("");
    setStep(Math.max(0, Math.min(data.cards.length - 1, index + by)));
  }

  useEffect(() => {
    if (gift) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") move(1);
      else if (event.key === "ArrowLeft") move(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // 공유는 누른 직후에만 열 수 있으므로 마지막 장의 이미지는 미리 만들어 둔다.
  useEffect(() => {
    if (card !== "photos") return;
    let left = false;
    cardImage(card, data).then(image => { if (!left) file.current = { card, data, image }; }, () => {});
    return () => { left = true; };
  }, [card, data]);

  const made = async () => file.current?.card === card && file.current.data === data ? file.current.image : cardImage(card, data);

  async function save() {
    if (busy.current) return;
    busy.current = true;
    try {
      const image = await made();
      const url = URL.createObjectURL(image);
      const link = document.createElement("a");
      link.href = url;
      link.download = image.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setNotice("이미지를 저장했어요");
    } catch {
      setNotice("이미지를 만들지 못했어요. 다시 눌러 주세요");
    } finally { busy.current = false; }
  }

  async function share() {
    if (busy.current) return;
    busy.current = true;
    try {
      const image = await made();
      if (navigator.canShare?.({ files: [image] })) await navigator.share({ files: [image] });
      else {
        // 공유 창이 없는 PC에서는 링크를 복사해 준다.
        await navigator.clipboard.writeText(location.origin + "/");
        setNotice("서울404 링크를 복사했어요");
      }
      if (!state.hiddenColor) {
        update({ hiddenColor: true });
        setGift(true);
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setNotice("공유하지 못했어요. 다시 눌러 주세요");
    } finally { busy.current = false; }
  }

  if (gift) return (
    <HiddenColor sound={state.sound} close={() => setGift(false)} wear={() => {
      update({ color: hiddenColor });
      navigate(paths.base);
    }} />
  );

  return (
    <div className="rc-page" data-card={card} style={{ background: backdropStyle(backdrops[card]), color }}>
      <header className="rc-top">
        <div className="rc-bar" role="progressbar" aria-label="리캡" aria-valuemin={1} aria-valuemax={data.cards.length} aria-valuenow={index + 1}>
          {data.cards.map((name, i) => <i key={name} data-on={i <= index} />)}
        </div>
        <button type="button" className="rc-close" aria-label="닫기" onClick={goBack}><LineIcon name="close" /></button>
      </header>
      <div className="rc-words" key={"words-" + card} aria-live="polite">
        <h1>{title.split("\n").map(line => <span key={line}>{line} </span>)}</h1>
        {text && <p className="rc-text" style={{ color: soft }}>{text}</p>}
      </div>
      <div className="rc-art" key={card} ref={motion}>
        {card === "receipt" && <div className="rc-printer" style={{ "--ratio": paper.width / paper.height } as CSSProperties}><img src="/v8/recap/printer.webp" alt="" /><img src="/v8/recap/slot.webp" alt="" /></div>}
        <div className="rc-paper">
          <CardArt card={card} data={data} label={describe(card, data)} />
          {card === "passport" && <div className="rc-cover" aria-hidden="true"><img src="/v8/recap/cover.webp" alt="" /><i /></div>}
        </div>
      </div>
      {index > 0 && <button type="button" className="rc-zone rc-prev" aria-label="이전" onClick={() => move(-1)} />}
      {card !== "photos" && <button type="button" className="rc-zone rc-next" aria-label="다음" onClick={() => move(1)} />}
      <footer className="rc-foot">
        {card === "box" && <p className="rc-hint">눌러서 하나씩 꺼내 보기</p>}
        {card === "type" && <p className="rc-friend">잘 맞는 여행자 · {data.traveler?.friend}</p>}
        {card === "photos" ? (
          <>
            <p className="rc-reward"><i aria-hidden="true">{state.hiddenColor ? <LineIcon name="check" size={24} /> : "?"}</i>
              {state.hiddenColor ? "포포 히든 컬러를 받았어요" : "공유하면 포포 히든 컬러를 줘요"}</p>
            <div>
              <button type="button" className="v-btn rc-white" onClick={save}><LineIcon name="download" />저장</button>
              <button type="button" className="v-btn" onClick={share}><LineIcon name="external" />공유</button>
            </div>
            <button type="button" className="rc-later" onClick={() => navigate(paths.base)}>기지로 돌아가기</button>
          </>
        ) : card !== "box" && (
          <button type="button" className="rc-save" onClick={save}><LineIcon name="download" />이 카드 저장</button>
        )}
      </footer>
      <p className="rc-notice" role="status">{notice}</p>
    </div>
  );
}
