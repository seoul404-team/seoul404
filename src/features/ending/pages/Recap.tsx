import "../recap.scss";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router";
import { hiddenColor } from "../../../shared/assets/popo";
import { playSound, wakeSound } from "../../../shared/audio/sound";
import { useMusic } from "../../../shared/audio/useMusic";
import { useSounds } from "../../../shared/audio/useSounds";
import { paths } from "../../../shared/navigation/paths";
import { useBack } from "../../../shared/navigation/useBack";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { useGameStore } from "../../progress";
import { cardSounds, openSound, recapSong, turnSound } from "../data/recapSounds";
import { artOf, backdrops, backdropStyle, cardImage, receiptRows } from "../model/drawing";
import { makeRecap, type Card, type RecapData } from "../model/recap";
import { CardArt } from "../ui/CardArt";
import { HiddenColor } from "../ui/HiddenColor";
import { Passport } from "../ui/Passport";
import { useDotMotion } from "../ui/useDotMotion";

function describe(card: Exclude<Card, "passport">, data: RecapData) {
  const { t } = data.copy;
  const unit = t("playUnit");
  switch (card) {
    case "box": return t("boxArt");
    case "tickets": return t("ticketsArt");
    case "receipt": return t("receiptArt", receiptRows(data).map(({ name, plays }) => `${name} ${plays}${unit}`).join(", "), data.total + unit);
    case "type": return t("typeArt", data.traveler?.name ?? "");
    case "photos": return t("photosArt");
  }
}

export function Recap() {
  const { state, stamps, update, openAll, actualBest } = useGameStore();
  const { trip, started, plays, feats, language } = state;
  const stamped = stamps.join();
  // 기록이 바뀔 때만 다시 만들어 그림을 다시 그리지 않는다.
  const data = useMemo(() => makeRecap({ ...state, best: actualBest }, stamps, undefined, openAll),
    [trip, started, plays, actualBest, feats, language, stamped, openAll]);
  const { t, lang } = data.copy;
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

  // 깜짝 선물 화면은 따로 팡파르를 울리므로 그동안 음악을 쉰다.
  const sounding = state.sound && !gift;
  useMusic(sounding ? recapSong : undefined);
  useSounds(sounding ? cardSounds[card] : undefined);

  function move(by: number) {
    setNotice("");
    const next = Math.max(0, Math.min(data.cards.length - 1, index + by));
    if (next === index) return;
    const audio = state.sound && wakeSound();
    if (audio) playSound(audio, audio.destination, card === "box" ? openSound : turnSound, audio.currentTime);
    setStep(next);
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
      setNotice(t("saved"));
    } catch {
      setNotice(t("saveFailed"));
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
        await navigator.clipboard.writeText(location.origin + import.meta.env.BASE_URL);
        setNotice(t("copied"));
      }
      if (!state.hiddenColor) {
        update({ hiddenColor: true });
        setGift(true);
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setNotice(t("shareFailed"));
    } finally { busy.current = false; }
  }

  if (gift) return (
    <HiddenColor language={language} sound={state.sound} close={() => setGift(false)} wear={() => {
      update({ color: hiddenColor });
      navigate(paths.base);
    }} />
  );

  return (
    <div lang={lang} className="rc-page" data-card={card} style={{ background: backdropStyle(backdrops[card]), color }}>
      <header className="rc-top">
        <div className="rc-bar" role="progressbar" aria-label={t("recap")} aria-valuemin={1} aria-valuemax={data.cards.length} aria-valuenow={index + 1}>
          {data.cards.map((name, i) => <i key={name} data-on={i <= index} />)}
        </div>
        <button type="button" className="rc-close" aria-label={t("close")} onClick={goBack}><LineIcon name="close" /></button>
      </header>
      <div className="rc-words" key={"words-" + card} aria-live="polite">
        <h1>{title.split("\n").map(line => <span key={line}>{line} </span>)}</h1>
        {text && <p className="rc-text" style={{ color: soft }}>{text}</p>}
      </div>
      <div className="rc-art" key={card} ref={motion}>
        {card === "receipt" && <div className="rc-printer" style={{ "--ratio": paper.width / paper.height } as CSSProperties}><img src="/v8/recap/printer.webp" alt="" /><img src="/v8/recap/slot.webp" alt="" /></div>}
        {card === "passport" ? <Passport data={data} /> : (
          <div className="rc-paper">
            <CardArt card={card} data={data} label={describe(card, data)} />
          </div>
        )}
      </div>
      {index > 0 && <button type="button" className="rc-zone rc-prev" aria-label={t("previous")} onClick={() => move(-1)} />}
      {card !== "photos" && <button type="button" className="rc-zone rc-next" aria-label={t("next")} onClick={() => move(1)} />}
      <footer className="rc-foot">
        {card === "box" && <p className="rc-hint">{t("boxHint")}</p>}
        {card === "type" && <p className="rc-friend">{t("friend", data.traveler?.friend ?? "")}</p>}
        {card === "photos" ? (
          <>
            <p className="rc-reward"><i aria-hidden="true">{state.hiddenColor ? <LineIcon name="check" size={24} /> : "?"}</i>
              {t(state.hiddenColor ? "hiddenGot" : "hiddenOffer")}</p>
            <div>
              <button type="button" className="v-btn rc-white" onClick={save}><LineIcon name="download" />{t("save")}</button>
              <button type="button" className="v-btn" onClick={share}><LineIcon name="external" />{t("share")}</button>
            </div>
            <button type="button" className="rc-later" onClick={() => navigate(paths.base)}>{t("back")}</button>
          </>
        ) : card !== "box" && (
          <button type="button" className="rc-save" onClick={save}><LineIcon name="download" />{t("saveCard")}</button>
        )}
      </footer>
      <p className="rc-notice" role="status">{notice}</p>
    </div>
  );
}
